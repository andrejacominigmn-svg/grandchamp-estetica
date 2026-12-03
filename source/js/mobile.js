(() => {
  const tela = window.matchMedia('(max-width: 620px)');
  const movimentoReduzido = window.matchMedia('(prefers-reduced-motion: reduce)');
  const topo = document.getElementById('topo');
  const palco = document.getElementById('inicio');
  const etapas = document.querySelector('.passos');
  const passos = [...etapas.children];
  const trilho = document.querySelector('.pacotes');
  const seletor = document.querySelector('.pacotes__seletor');
  const links = [...seletor.querySelectorAll('a')];
  const cartoes = [...trilho.children];
  const limitar = (valor) => Math.max(0, Math.min(1, valor));
  let quadro;
  let atual = -1;
  let etapaAtual = -1;

  const servicos = [...document.querySelectorAll('.servico__corpo')].map((corpo, i) => {
    const titulo = corpo.querySelector('h3');
    const descricao = corpo.querySelector('p');
    const htmlOriginal = titulo.innerHTML;
    const botao = document.createElement('button');
    botao.type = 'button';
    botao.className = 'servico__alternar';
    botao.innerHTML = `<span class="servico__alternar-texto">${htmlOriginal}</span>`;
    descricao.id = `servico-detalhe-${i + 1}`;
    botao.setAttribute('aria-controls', descricao.id);
    botao.addEventListener('click', () => selecionarServico(servicoAtivo === i ? -1 : i));
    return { titulo, descricao, htmlOriginal, botao };
  });
  let servicoAtivo = 0;

  function selecionarServico(indice) {
    servicoAtivo = indice;
    servicos.forEach(({ botao, descricao }, i) => {
      const aberto = i === indice;
      botao.setAttribute('aria-expanded', String(aberto));
      descricao.hidden = !aberto;
      descricao.closest('.servico').classList.toggle('servico--aberto', aberto);
    });
    programarProgresso();
  }

  function atualizarProgresso() {
    quadro = undefined;
    if (!tela.matches) return;
    const linha = etapas.getBoundingClientRect();
    const alcance = passos.at(-1).offsetTop + 6;
    const posicao = Math.max(0, Math.min(alcance, window.innerHeight * .66 - linha.top));
    etapas.style.setProperty('--alcance-etapas', `${alcance}px`);
    const indice = passos.findLastIndex((passo) => passo.offsetTop <= posicao);
    if (indice !== etapaAtual) {
      passos.forEach((passo, i) => passo.classList.toggle('passo--atual', i === indice));
      etapaAtual = indice;
    }
    if (movimentoReduzido.matches) return;
    const altura = window.innerHeight;
    const rolagem = document.documentElement.scrollHeight - altura;
    topo.style.setProperty('--progresso-pagina', limitar(window.scrollY / Math.max(1, rolagem)));
    const deslocamento = limitar(window.scrollY / Math.max(1, altura * .45));
    palco.style.setProperty('--enquadramento-hero', `${78 - deslocamento * 12}%`);
    etapas.style.setProperty('--progresso-etapas', limitar(posicao / Math.max(1, alcance)));
  }

  function programarProgresso() {
    if (tela.matches && !quadro) {
      quadro = requestAnimationFrame(atualizarProgresso);
    }
  }

  function atualizarPacote() {
    if (!tela.matches) return;
    const ponto = trilho.scrollLeft + cartoes[0].offsetLeft;
    const indice = cartoes.reduce((melhor, cartao, i) =>
      Math.abs(cartao.offsetLeft - ponto) < Math.abs(cartoes[melhor].offsetLeft - ponto) ? i : melhor, 0);
    if (indice === atual) return;
    atual = indice;
    seletor.style.setProperty('--pacote-atual', indice);
    links.forEach((link, i) => {
      if (i === indice) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    });
  }

  links.forEach((link, indice) => {
    link.addEventListener('click', (evento) => {
      if (!tela.matches || evento.metaKey || evento.ctrlKey || evento.shiftKey || evento.altKey) return;
      evento.preventDefault();
      trilho.scrollTo({
        left: cartoes[indice].offsetLeft - cartoes[0].offsetLeft,
        behavior: movimentoReduzido.matches ? 'instant' : 'smooth',
      });
    });
  });

  function ajustarTela() {
    if (tela.matches) {
      servicos.forEach(({ titulo, botao }) => { if (!titulo.contains(botao)) titulo.replaceChildren(botao); });
      selecionarServico(servicoAtivo);
      atualizarPacote();
    } else {
      servicos.forEach(({ titulo, htmlOriginal, descricao }) => {
        if (titulo.querySelector('button')) titulo.innerHTML = htmlOriginal;
        descricao.hidden = false;
        descricao.closest('.servico').classList.remove('servico--aberto');
      });
    }
    if (!tela.matches || movimentoReduzido.matches) {
      topo.style.removeProperty('--progresso-pagina');
      etapas.style.removeProperty('--progresso-etapas');
      palco.style.removeProperty('--enquadramento-hero');
    }
    programarProgresso();
  }

  trilho.addEventListener('scroll', atualizarPacote, { passive: true });
  window.addEventListener('scroll', programarProgresso, { passive: true });
  window.addEventListener('resize', ajustarTela);
  tela.addEventListener('change', ajustarTela);
  movimentoReduzido.addEventListener('change', ajustarTela);
  ajustarTela();

  // Efeito tátil nos 3 cartões de specs do Hero no mobile (ao tocar ou deslizar o dedo)
  const specs = document.querySelector('.hero__specs');
  if (specs) {
    const specsCells = [...specs.children];
    let specsTimer = 0;

    function ativarSpec(celula) {
      specsCells.forEach((c) => c.classList.toggle('is-ativo', c === celula));
    }

    function atualizarSpecPorToque(ev) {
      if (!tela.matches || movimentoReduzido.matches || ev.touches.length !== 1) return;
      if (specsTimer) { clearTimeout(specsTimer); specsTimer = 0; }
      const t = ev.touches[0];
      const alvo = document.elementFromPoint(t.clientX, t.clientY)?.closest('.hero__specs > div');
      ativarSpec(alvo && specs.contains(alvo) ? alvo : null);
    }

    function limparSpecsSuave() {
      if (specsTimer) clearTimeout(specsTimer);
      specsTimer = window.setTimeout(() => {
        specsTimer = 0;
        ativarSpec(null);
      }, 400);
    }

    specs.addEventListener('touchstart', atualizarSpecPorToque, { passive: true });
    specs.addEventListener('touchmove', atualizarSpecPorToque, { passive: true });
    specs.addEventListener('touchend', limparSpecsSuave, { passive: true });
    specs.addEventListener('touchcancel', limparSpecsSuave, { passive: true });
  }
})();
