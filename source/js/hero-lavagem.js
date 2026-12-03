(() => {
  const palco = document.querySelector('.hero__lavagem');
  if (!palco) return;
  const antes = palco.querySelector('.hero__antes');
  const depois = palco.querySelector('.hero__depois');
  const cena = palco.querySelector('.hero__cena');
  const controle = palco.querySelector('.hero__controle');
  const titulo = document.querySelector('.hero .titulo-xl');
  const rotulo = document.querySelector('.hero__texto .rotulo');
  const linhas = [...titulo.querySelectorAll('.hero__titulo-linha')];
  const statusTexto = palco.querySelector('.hero__status-texto');
  const statusPct = palco.querySelector('.hero__status-pct');
  const statusDica = palco.querySelector('.hero__status-dica');
  const barra = palco.querySelector('.hero__barra');
  const preferencia = window.matchMedia('(prefers-reduced-motion: reduce)');
  const telaMobile = window.matchMedia('(max-width: 620px)');
  const telaInterativa = window.matchMedia('(min-width: 621px) and (any-hover: hover)');
  const hero = palco.closest('.hero');
  const feixeMobile = document.createElement('span');
  feixeMobile.className = 'hero__feixe-mobile';
  feixeMobile.setAttribute('aria-hidden', 'true');
  hero.append(feixeMobile);

  function posicionarFeixeMobile(progresso, opacidade) {
    if (!telaMobile.matches) return;
    const imagem = cena.getBoundingClientRect();
    const y = imagem.top - hero.getBoundingClientRect().top + imagem.height * progresso / 100;
    feixeMobile.style.transform = `translateY(${y.toFixed(2)}px)`;
    feixeMobile.style.opacity = opacidade;
  }

  const limitar = (v, min, max) => Math.max(min, Math.min(max, v));

  // Curva cinematográfica suave: aceleração progressiva no teto, velocidade constante na grade/H1 e pouso macio
  function curvaCinema(t) {
    return t < 0.5
      ? 2 * t * t * (1.35 - 0.7 * t)
      : 1 - Math.pow(-2 * t + 2, 2.2) / 2;
  }

  let disponivel = false;
  let concluidoPrimeiraVez = false;
  let visivel = true;
  let saiuDoHero = false;

  let quadroAbertura = 0;
  let ultimoFrameAbertura = 0;
  let tempoDecorridoMs = 0;
  const atrasoInicialMs = 460;

  let alturas = [];
  let fimTitulo = 0;
  let alturaRotulo = 0;
  let fimRotulo = 0;
  let fimAlvo = 105;

  let quadroInterativo = 0;
  let ultimoTempoManual = 0;
  let timerRetorno = 0;
  let emInspecaoManual = false;
  let retornandoSuave = false;
  let progressoAlvo = 100;
  let progressoAtual = -4;

  function atualizarHud(pct, modo) {
    const valor = limitar(Math.round(pct), 0, 100);
    if (statusPct) statusPct.textContent = `${valor}%`;
    if (barra) barra.style.setProperty('--barra-escala', (valor / 100).toFixed(3));
    if (statusTexto) {
      if (modo === 'manual') statusTexto.textContent = 'Comparando pintura';
      else if (valor >= 99) statusTexto.textContent = 'Brilho espelhado';
      else statusTexto.textContent = 'Lavagem em curso';
    }
    if (statusDica) {
      if (!concluidoPrimeiraVez) {
        statusDica.textContent = 'Revelando acabamento espelhado...';
      } else if (modo === 'manual') {
        statusDica.textContent = 'Acima: verniz limpo · Abaixo: antes';
      } else {
        statusDica.textContent = 'Passe o cursor no carro para comparar';
      }
    }
  }

  function medirTitulo() {
    const imagem = cena.getBoundingClientRect();
    if (!imagem.height) return;
    const caixaRotulo = rotulo.getBoundingClientRect();
    alturaRotulo = ((caixaRotulo.top + caixaRotulo.height * 0.5 - imagem.top) / imagem.height) * 100;
    alturas = linhas.map((linha) => {
      const caixa = linha.getBoundingClientRect();
      return ((caixa.top + caixa.height * 0.46 - imagem.top) / imagem.height) * 100;
    });
    fimRotulo = Math.max(alturaRotulo + 16, (alturas[0] ?? alturaRotulo + 16) + 4);
    fimTitulo = ((linhas.at(-1).getBoundingClientRect().bottom + (telaMobile.matches ? 10 : 54) - imagem.top) / imagem.height) * 100;
    fimAlvo = Math.max(105, fimTitulo + 6);
  }

  function aplicarEstadoFinal() {
    concluidoPrimeiraVez = true;
    progressoAtual = 100;
    progressoAlvo = 100;
    palco.classList.remove('lavagem-ativa');
    palco.classList.add('lavagem-concluida', 'lavagem-habilitada');
    cena.style.setProperty('--feixe-opacidade', '0');
    feixeMobile.style.opacity = '0';
    cena.style.setProperty('--lavagem-progresso', '104%');
    rotulo.classList.remove('rotulo--lavando');
    rotulo.classList.add('rotulo--lavado');
    titulo.classList.add('titulo--lavado');
    linhas.forEach((linha) => linha.classList.remove('linha--lavando'));
    atualizarHud(100, 'concluido');
  }

  // ===== 1. PRIMEIRA ABERTURA: Varredura da marca ininterrupta + sincronia Y com o H1 =====
  function animarPrimeiraVarredura(agora) {
    quadroAbertura = 0;
    if (concluidoPrimeiraVez) return;
    if (preferencia.matches) {
      aplicarEstadoFinal();
      return;
    }
    if (!visivel || document.hidden) {
      ultimoFrameAbertura = 0;
      return;
    }

    const dtMs = ultimoFrameAbertura ? Math.min(50, agora - ultimoFrameAbertura) : 16;
    ultimoFrameAbertura = agora;
    tempoDecorridoMs += dtMs;

    const duracaoMs = telaMobile.matches ? 8800 : 6200;

    if (tempoDecorridoMs < atrasoInicialMs) {
      progressoAtual = -4;
      cena.style.setProperty('--lavagem-progresso', '-4%');
      cena.style.setProperty('--feixe-opacidade', '0');
      feixeMobile.style.opacity = '0';
      atualizarHud(0, 'abertura');
      quadroAbertura = requestAnimationFrame(animarPrimeiraVarredura);
      return;
    }

    const u = limitar((tempoDecorridoMs - atrasoInicialMs) / duracaoMs, 0, 1);
    const avanco = curvaCinema(u);
    progressoAtual = -4 + avanco * (fimAlvo + 4);

    // Opacidade orgânica do feixe ao entrar no topo e sair na base do para-choque
    let opacidadeFeixe = 1;
    if (progressoAtual < 4) opacidadeFeixe = limitar((progressoAtual + 4) / 8, 0, 1);
    else if (telaMobile.matches) opacidadeFeixe = limitar((fimTitulo + 4 - progressoAtual) / 6, 0, 1);
    else if (progressoAtual > 95) opacidadeFeixe = limitar((103 - progressoAtual) / 8, 0, 1);

    cena.style.setProperty('--lavagem-progresso', `${progressoAtual.toFixed(2)}%`);
    cena.style.setProperty('--feixe-opacidade', opacidadeFeixe.toFixed(3));
    posicionarFeixeMobile(progressoAtual, opacidadeFeixe.toFixed(3));
    atualizarHud(progressoAtual, 'abertura');

    // Sincronia na mesma altura vertical (Y): Rótulo e cada linha do H1 ficam com a cor da marca quando o feixe passa
    rotulo.classList.toggle('rotulo--lavando', progressoAtual >= alturaRotulo && progressoAtual < fimRotulo);
    rotulo.classList.toggle('rotulo--lavado', progressoAtual >= fimRotulo);
    const terminouTitulo = progressoAtual >= fimTitulo && fimTitulo > 0;
    titulo.classList.toggle('titulo--lavado', terminouTitulo);
    linhas.forEach((linha, i) => {
      linha.classList.toggle('linha--lavando', !terminouTitulo && progressoAtual >= alturas[i]);
    });

    if (u < 1) {
      quadroAbertura = requestAnimationFrame(animarPrimeiraVarredura);
    } else {
      aplicarEstadoFinal();
    }
  }

  function retomarAberturaSeNecessario() {
    if (!disponivel || concluidoPrimeiraVez) return;
    if (preferencia.matches) {
      aplicarEstadoFinal();
      return;
    }
    palco.classList.add('lavagem-ativa');
    if (visivel && !document.hidden && !quadroAbertura) {
      ultimoFrameAbertura = 0;
      quadroAbertura = requestAnimationFrame(animarPrimeiraVarredura);
    }
  }

  function reiniciarAbertura() {
    if (quadroAbertura) { cancelAnimationFrame(quadroAbertura); quadroAbertura = 0; }
    if (quadroInterativo) { cancelAnimationFrame(quadroInterativo); quadroInterativo = 0; }
    if (timerRetorno) { clearTimeout(timerRetorno); timerRetorno = 0; }
    concluidoPrimeiraVez = false;
    emInspecaoManual = false;
    retornandoSuave = false;
    ultimoFrameAbertura = 0;
    tempoDecorridoMs = 0;
    progressoAtual = -4;
    progressoAlvo = 100;
    palco.classList.remove('lavagem-concluida', 'lavagem-habilitada', 'lavagem-ativa');
    cena.style.setProperty('--lavagem-progresso', '-4%');
    cena.style.setProperty('--feixe-opacidade', '0');
    feixeMobile.style.opacity = '0';
    rotulo.classList.remove('rotulo--lavando', 'rotulo--lavado');
    titulo.classList.remove('titulo--lavado');
    linhas.forEach((linha) => linha.classList.remove('linha--lavando'));
    atualizarHud(0, 'abertura');
    medirTitulo();
    retomarAberturaSeNecessario();
  }

  // ===== 2. PÓS-ABERTURA: Inspeção manual suave, amortecida e sem quedas ao subir =====
  function animarInspecaoManual(agora) {
    quadroInterativo = 0;
    const dt = ultimoTempoManual ? limitar((agora - ultimoTempoManual) / 1000, 0.004, 0.05) : 0.016;
    ultimoTempoManual = agora;

    const diff = progressoAlvo - progressoAtual;
    // Amortecimento hidráulico calibrado: responsivo sem hipersensibilidade, independente de 60Hz/144Hz
    const ganho = retornandoSuave ? (1 - Math.exp(-3.4 * dt)) : (1 - Math.exp(-6.0 * dt));
    const velMax = (retornandoSuave ? 52 : 94) * dt;
    const passo = limitar(diff * ganho, -velMax, velMax);

    if (Math.abs(diff) <= 0.15) {
      progressoAtual = progressoAlvo;
    } else {
      progressoAtual += passo;
    }

    cena.style.setProperty('--lavagem-progresso', `${progressoAtual.toFixed(2)}%`);
    atualizarHud(progressoAtual, emInspecaoManual ? 'manual' : 'concluido');

    if (Math.abs(progressoAlvo - progressoAtual) > 0.15) {
      quadroInterativo = requestAnimationFrame(animarInspecaoManual);
    } else {
      ultimoTempoManual = 0;
      if (!emInspecaoManual && progressoAtual >= 100) {
        retornandoSuave = false;
        palco.classList.remove('lavagem-ativa');
        cena.style.setProperty('--feixe-opacidade', '0');
        atualizarHud(100, 'concluido');
      }
    }
  }

  function iniciarLoopInterativo() {
    if (!quadroInterativo) {
      ultimoTempoManual = 0;
      quadroInterativo = requestAnimationFrame(animarInspecaoManual);
    }
  }

  function agendarRetornoSuave(atraso = 700) {
    if (timerRetorno) clearTimeout(timerRetorno);
    emInspecaoManual = false;
    // Pausa generosa antes de retornar suavemente, impedindo que a linha despenque ao sair pelo topo
    timerRetorno = window.setTimeout(() => {
      timerRetorno = 0;
      if (emInspecaoManual) return;
      retornandoSuave = true;
      cena.style.setProperty('--feixe-opacidade', '0.68');
      progressoAlvo = 102;
      iniciarLoopInterativo();
    }, atraso);
  }

  function processarPonteiro(clientX, clientY) {
    // Bloqueia qualquer interferência do mouse até o término da primeira abertura
    if (!concluidoPrimeiraVez || preferencia.matches || !telaInterativa.matches) return;

    const rect = cena.getBoundingClientRect();
    if (!rect.height || !rect.width) return;

    const dentroEstrito =
      clientX >= rect.left && clientX <= rect.right &&
      clientY >= rect.top && clientY <= rect.bottom;

    // Zona amortecida estendida (145px acima do topo): subir rápido ancora a linha lá em cima sem despencar
    const dentroConforto =
      clientX >= rect.left - 44 && clientX <= rect.right + 44 &&
      clientY >= rect.top - 145 && clientY <= rect.bottom + 95;

    if (dentroEstrito || ((emInspecaoManual || timerRetorno || retornandoSuave) && dentroConforto)) {
      if (timerRetorno) {
        clearTimeout(timerRetorno);
        timerRetorno = 0;
      }
      retornandoSuave = false;
      if (!emInspecaoManual) {
        emInspecaoManual = true;
        palco.classList.add('lavagem-ativa');
      }
      cena.style.setProperty('--feixe-opacidade', '0.96');
      progressoAlvo = limitar(((clientY - rect.top) / rect.height) * 100, 1.5, 98.5);
      iniciarLoopInterativo();
    } else if (emInspecaoManual) {
      agendarRetornoSuave();
    }
  }

  window.addEventListener('pointermove', (ev) => {
    if (ev.pointerType !== 'mouse') return;
    processarPonteiro(ev.clientX, ev.clientY);
  }, { passive: true });

  window.addEventListener('pointerout', (ev) => {
    if (!ev.relatedTarget && emInspecaoManual) agendarRetornoSuave();
  }, { passive: true });

  // ===== 3. CONTROLE TÁTIL NO MOBILE (arrastar botão ⇅ ou tocar no carro) =====
  function atualizarToqueMobile(clientY) {
    if (!concluidoPrimeiraVez || preferencia.matches || !telaMobile.matches) return;
    const rect = cena.getBoundingClientRect();
    if (!rect.height) return;
    if (timerRetorno) { clearTimeout(timerRetorno); timerRetorno = 0; }
    retornandoSuave = false;
    if (!emInspecaoManual) {
      emInspecaoManual = true;
      palco.classList.add('lavagem-ativa');
    }
    cena.style.setProperty('--feixe-opacidade', '0.96');
    progressoAlvo = limitar(((clientY - rect.top) / rect.height) * 100, 2, 98);
    iniciarLoopInterativo();
  }

  let arrastandoControle = false;
  if (controle) {
    controle.addEventListener('touchstart', (ev) => {
      if (!concluidoPrimeiraVez || preferencia.matches || !telaMobile.matches || ev.touches.length !== 1) return;
      arrastandoControle = true;
      atualizarToqueMobile(ev.touches[0].clientY);
    }, { passive: true });
    controle.addEventListener('touchmove', (ev) => {
      if (!arrastandoControle || ev.touches.length !== 1) return;
      atualizarToqueMobile(ev.touches[0].clientY);
    }, { passive: true });
    const soltarControle = () => {
      if (!arrastandoControle) return;
      arrastandoControle = false;
      agendarRetornoSuave(1800);
    };
    controle.addEventListener('touchend', soltarControle, { passive: true });
    controle.addEventListener('touchcancel', soltarControle, { passive: true });
  }

  let toqueCenaInicio;
  cena.addEventListener('touchstart', (ev) => {
    if (!concluidoPrimeiraVez || preferencia.matches || !telaMobile.matches || ev.touches.length !== 1) return;
    if (ev.target.closest('.hero__controle, .hero__nota')) return;
    toqueCenaInicio = { x: ev.touches[0].clientX, y: ev.touches[0].clientY, t: performance.now() };
  }, { passive: true });
  cena.addEventListener('touchend', (ev) => {
    if (!toqueCenaInicio) return;
    const toque = ev.changedTouches[0];
    const dist = Math.hypot(toque.clientX - toqueCenaInicio.x, toque.clientY - toqueCenaInicio.y);
    const duracao = performance.now() - toqueCenaInicio.t;
    toqueCenaInicio = undefined;
    if (dist <= 10 && duracao <= 300) {
      atualizarToqueMobile(toque.clientY);
      agendarRetornoSuave(2000);
    }
  }, { passive: true });
  cena.addEventListener('touchcancel', () => { toqueCenaInicio = undefined; }, { passive: true });

  function aguardarImagem(img) {
    if (img.complete) return img.naturalWidth ? Promise.resolve() : Promise.reject(new Error('Imagem indisponível'));
    return new Promise((resolve, reject) => {
      img.addEventListener('load', resolve, { once: true });
      img.addEventListener('error', reject, { once: true });
    });
  }

  atualizarHud(0, 'abertura');

  Promise.all([aguardarImagem(antes), aguardarImagem(depois)]).then(() => {
    disponivel = true;
    medirTitulo();
    retomarAberturaSeNecessario();
  }).catch(() => {
    if (depois.naturalWidth) depois.style.clipPath = 'none';
  });

  preferencia.addEventListener('change', () => {
    if (preferencia.matches && disponivel) aplicarEstadoFinal();
  });
  window.addEventListener('resize', medirTitulo);
  document.fonts?.ready.then(medirTitulo);
  setTimeout(medirTitulo, 900);
  document.addEventListener('visibilitychange', () => {
    if (!concluidoPrimeiraVez) retomarAberturaSeNecessario();
  });

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entrada]) => {
      visivel = entrada.isIntersecting;
      if (!visivel) {
        saiuDoHero = true;
        if (emInspecaoManual) agendarRetornoSuave();
      } else if (saiuDoHero && telaMobile.matches && disponivel && !preferencia.matches) {
        saiuDoHero = false;
        reiniciarAbertura();
      } else {
        saiuDoHero = false;
        if (!concluidoPrimeiraVez) retomarAberturaSeNecessario();
      }
    }).observe(palco.closest('.hero'));
  }
})();
