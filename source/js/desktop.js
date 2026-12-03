(() => {
  const desktop = window.matchMedia('(min-width: 961px)');
  const reduzir = window.matchMedia('(prefers-reduced-motion: reduce)');
  const secoes = [...document.querySelectorAll('main > section')];
  const navegacao = [...document.querySelectorAll('#menu a[href^="#"]')];
  const etapas = document.querySelector('#processo .passos');
  const passos = [...etapas.children];
  const fotoProcesso = document.querySelector('#processo .processo__foto');
  const cenaProcesso = fotoProcesso?.querySelector('.processo__cena');
  const cenaEtapa = fotoProcesso?.querySelector('.processo__cena-etapa');
  const cenaTitulo = fotoProcesso?.querySelector('.processo__cena-titulo');
  const iluminados = [...document.querySelectorAll('.pacote, .servico, .depo')];

  let quadro = 0;
  let alvoLuz;
  let ponteiro;
  let etapaAtual = -1;

  function atualizar() {
    quadro = 0;
    if (!desktop.matches || reduzir.matches || document.hidden) return;
    const altura = window.innerHeight;
    const atual = secoes.findLast((secao) => secao.getBoundingClientRect().top <= altura * .38);
    navegacao.forEach((link) => {
      if (atual && link.hash === '#' + atual.id) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });

    const linha = etapas.getBoundingClientRect();
    if (linha.top < altura && linha.bottom > 0) {
      const progresso = Math.max(0, Math.min(1, (altura * .58 - linha.top) / Math.max(1, linha.height)));
      etapas.style.setProperty('--processo-avanco', progresso.toFixed(3));
      if (fotoProcesso) {
        fotoProcesso.style.setProperty('--processo-foto-y', `${((0.5 - progresso) * 12).toFixed(1)}px`);
      }
      const indice = Math.min(passos.length - 1, Math.floor(progresso * passos.length));
      if (indice !== etapaAtual) {
        passos.forEach((passo, i) => passo.classList.toggle('passo--foco', i === indice));
        etapaAtual = indice;
        if (cenaEtapa && cenaTitulo && cenaProcesso) {
          cenaEtapa.textContent = `ETAPA 0${indice + 1} / 0${passos.length} · PROTOCOLO TÉCNICO`;
          cenaTitulo.textContent = passos[indice].querySelector('h3').textContent;
          cenaProcesso.style.setProperty('--cena-avanco', ((indice + 1) / passos.length).toFixed(2));
        }
      }
    }

    if (alvoLuz && ponteiro) {
      const caixa = alvoLuz.getBoundingClientRect();
      alvoLuz.style.setProperty('--luz-x', `${ponteiro.x - caixa.left}px`);
      alvoLuz.style.setProperty('--luz-y', `${ponteiro.y - caixa.top}px`);
    }
  }

  function programar() {
    if (desktop.matches && !reduzir.matches && !quadro && !document.hidden) {
      quadro = requestAnimationFrame(atualizar);
    }
  }

  iluminados.forEach((item) => {
    item.addEventListener('pointermove', (evento) => {
      if (!desktop.matches || reduzir.matches || evento.pointerType !== 'mouse') return;
      alvoLuz = item;
      ponteiro = { x: evento.clientX, y: evento.clientY };
      programar();
    }, { passive: true });
    item.addEventListener('pointerleave', () => {
      alvoLuz = undefined;
      ponteiro = undefined;
    });
  });

  if ('IntersectionObserver' in window) {
    const observador = new IntersectionObserver((entradas) => {
      if (!desktop.matches || reduzir.matches) return;
      entradas.forEach((entrada) => {
        if (entrada.isIntersecting) entrada.target.classList.add('cena--vista');
      });
    }, { threshold: .08 });
    secoes.filter((secao) => secao.id !== 'inicio').forEach((secao) => observador.observe(secao));
  }

  function configurar() {
    const ativo = desktop.matches && !reduzir.matches;
    document.documentElement.classList.toggle('desktop-cinema', ativo);
    if (!ativo) {
      if (quadro) cancelAnimationFrame(quadro);
      quadro = 0;
      etapas.style.removeProperty('--processo-avanco');
      fotoProcesso?.style.removeProperty('--processo-foto-y');
      passos.forEach((passo) => passo.classList.remove('passo--foco'));
      navegacao.forEach((link) => link.removeAttribute('aria-current'));
      iluminados.forEach((item) => {
        item.style.removeProperty('--luz-x');
        item.style.removeProperty('--luz-y');
      });
      etapaAtual = -1;
    }
    programar();
  }

  window.addEventListener('scroll', programar, { passive: true });
  window.addEventListener('resize', programar);
  document.addEventListener('visibilitychange', programar);
  desktop.addEventListener('change', configurar);
  reduzir.addEventListener('change', configurar);
  configurar();
})();
