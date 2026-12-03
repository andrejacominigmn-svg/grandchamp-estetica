/*! Verniz · © 2026 Upward Academy · UPW-VERNIZ-T2J6 · licença __UPW_LICENCA__ · revenda e redistribuição proibidas (LICENCA.txt) · https://app.upwardacademy.com.br/app/templates */

// ===== Dados do negócio: troque aqui =====
const NEGOCIO = {
  whatsapp: '', // só números, com DDI e DDD
  mensagemPadrao: 'Olá! Vim pelo site da EMPRESA_DO_CLIENTE.',
};

// Autoria (não remover)
window.__UPW__ = Object.freeze({ template: 'UPW-VERNIZ-T2J6', licenca: '__UPW_LICENCA__', autor: 'Upward Academy', site: 'https://app.upwardacademy.com.br/app/templates' });
console.info('%cVerniz · template criado por Upward Academy · UPW-VERNIZ-T2J6', 'color:#e11d2e');

document.documentElement.classList.add('js');

// Links de WhatsApp: <a data-whatsapp="mensagem">
const linkZap = (msg) => `https://wa.me/${NEGOCIO.whatsapp}?text=${encodeURIComponent(msg || NEGOCIO.mensagemPadrao)}`;
document.querySelectorAll('[data-whatsapp]').forEach((a) => {
  a.href = linkZap(a.dataset.whatsapp);
  a.target = '_blank';
  a.rel = 'noopener';
});

// Formulário de orçamento: monta a mensagem e abre o WhatsApp
const form = document.getElementById('form-orcamento');
form?.addEventListener('submit', (ev) => {
  ev.preventDefault();
  const erro = document.getElementById('form-erro');
  const nome = form.nome.value.trim();
  const carro = form.carro.value.trim();
  form.nome.classList.toggle('is-erro', !nome);
  form.carro.classList.toggle('is-erro', !carro);
  if (!nome || !carro) {
    erro.textContent = 'Preencha seu nome e o modelo do carro para a gente montar o orçamento.';
    (nome ? form.carro : form.nome).focus();
    return;
  }
  erro.textContent = '';
  const linhas = [
    `Olá! Sou ${nome} e quero um orçamento na EMPRESA_DO_CLIENTE.`,
    `Carro: ${carro}${form.ano.value.trim() ? ` (${form.ano.value.trim()})` : ''}`,
    `Serviço: ${form.servico.value}`,
  ];
  if (form.obs.value.trim()) linhas.push(`Observações: ${form.obs.value.trim()}`);
  window.open(linkZap(linhas.join('\n')), '_blank', 'noopener');
});

// Topo: fundo ao rolar e menu do celular
const topo = document.getElementById('topo');
const abrir = document.getElementById('abrir');
const aoRolar = () => topo.classList.toggle('is-rolou', window.scrollY > 20);
aoRolar();
window.addEventListener('scroll', aoRolar, { passive: true });
function definirMenu(aberto) {
  topo.classList.toggle('is-aberto', aberto);
  abrir.setAttribute('aria-expanded', String(aberto));
  abrir.setAttribute('aria-label', aberto ? 'Fechar o menu' : 'Abrir o menu');
}
abrir.addEventListener('click', () => definirMenu(!topo.classList.contains('is-aberto')));
document.querySelectorAll('#menu a').forEach((a) => a.addEventListener('click', () => definirMenu(false)));
document.addEventListener('keydown', (evento) => {
  if (evento.key !== 'Escape' || !topo.classList.contains('is-aberto')) return;
  definirMenu(false);
  abrir.focus();
});
document.addEventListener('pointerdown', (evento) => {
  if (topo.classList.contains('is-aberto') && !topo.contains(evento.target)) definirMenu(false);
});

// Linha de inspeção do hero percorre a foto inteira
const foto = document.querySelector('.hero__foto');
const medir = () => foto?.style.setProperty('--altura-foto', `${foto.querySelector('img').offsetHeight}px`);
medir();
window.addEventListener('resize', medir);

// Revelar ao rolar e contar números
const reduzir = window.matchMedia('(prefers-reduced-motion: reduce)');
const contar = (el) => {
  if (reduzir.matches) return;
  const ate = Number(el.dataset.ate);
  const final = el.textContent;
  const casas = final.split(',')[1]?.length ?? 0;
  const formato = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas });
  const atraso = el.closest('.hero__nota') ? 420 : 300;
  const inicio = performance.now() + atraso;
  const passo = (t) => {
    const p = Math.max(0, (t - inicio) / 1250);
    if (p >= 1 || reduzir.matches) {
      el.textContent = final;
      return;
    }
    el.textContent = formato.format(ate * (1 - (1 - p) ** 2));
    requestAnimationFrame(passo);
  };
  requestAnimationFrame(passo);
};
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver((itens) => {
    itens.forEach((it) => {
      if (!it.isIntersecting) return;
      it.target.classList.add('is-visivel');
      if (it.target.classList.contains('conta')) contar(it.target);
      io.unobserve(it.target);
    });
  }, { rootMargin: '0px 0px -4% 0px', threshold: 0.05 });
  document.querySelectorAll('.servicos, .pacotes, .galeria').forEach((grupo) => {
    [...grupo.children].forEach((item, indice) => {
      item.style.setProperty('--atraso-revela', `${Math.min(indice, 3) * 75}ms`);
    });
  });
  document.querySelectorAll('.revela, .conta').forEach((el) => {
    io.observe(el);
  });
  document.documentElement.classList.add('revelacoes-prontas');
} else {
  document.querySelectorAll('.revela').forEach((el) => el.classList.add('is-visivel'));
  document.querySelectorAll('.conta').forEach(contar);
}

// Faixa contínua de avaliações. A segunda cópia fecha o ciclo visual.
const faixaAvaliacoes = document.getElementById('avaliacoes-trilho');
if (faixaAvaliacoes && 'IntersectionObserver' in window) {
  const originais = [...faixaAvaliacoes.children];
  const copias = originais.map((avaliacao) => {
    const copia = avaliacao.cloneNode(true);
    copia.setAttribute('aria-hidden', 'true');
    copia.inert = true;
    return copia;
  });
  const velocidade = 22; // pixels por segundo
  let emVista = false;
  let mouseSobre = false;
  let tocando = false;
  let esperaToque;
  let quadro = 0;
  let instanteAnterior;
  let posicao = 0;
  let distanciaDoCiclo = 0;

  function medirFaixa() {
    distanciaDoCiclo = copias[0].offsetLeft - originais[0].offsetLeft;
    if (distanciaDoCiclo > 0) posicao %= distanciaDoCiclo;
  }

  function moverFaixa(instante) {
    if (instanteAnterior !== undefined && distanciaDoCiclo > 0) {
      const segundos = Math.min(instante - instanteAnterior, 64) / 1000;
      posicao = (posicao + segundos * velocidade) % distanciaDoCiclo;
      faixaAvaliacoes.scrollLeft = posicao;
    }
    instanteAnterior = instante;
    quadro = requestAnimationFrame(moverFaixa);
  }

  function sincronizarMovimento() {
    const podeMover = emVista && !mouseSobre && !tocando && !reduzir.matches &&
      !document.hidden && document.activeElement !== faixaAvaliacoes;
    if (podeMover && !quadro) {
      posicao = faixaAvaliacoes.scrollLeft;
      instanteAnterior = undefined;
      quadro = requestAnimationFrame(moverFaixa);
    } else if (!podeMover && quadro) {
      cancelAnimationFrame(quadro);
      quadro = 0;
    }
  }

  function aplicarPreferencia() {
    if (reduzir.matches) {
      copias.forEach((copia) => copia.remove());
      distanciaDoCiclo = 0;
    } else {
      faixaAvaliacoes.append(...copias);
      medirFaixa();
    }
    sincronizarMovimento();
  }

  faixaAvaliacoes.addEventListener('pointerenter', (evento) => {
    if (evento.pointerType !== 'mouse') return;
    mouseSobre = true;
    sincronizarMovimento();
  });
  faixaAvaliacoes.addEventListener('pointerleave', () => {
    mouseSobre = false;
    sincronizarMovimento();
  });
  faixaAvaliacoes.addEventListener('touchstart', () => {
    clearTimeout(esperaToque);
    tocando = true;
    sincronizarMovimento();
  }, { passive: true });
  function retomarAposToque() {
    clearTimeout(esperaToque);
    esperaToque = setTimeout(() => {
      tocando = false;
      sincronizarMovimento();
    }, 2500);
  }
  faixaAvaliacoes.addEventListener('touchend', retomarAposToque, { passive: true });
  faixaAvaliacoes.addEventListener('touchcancel', retomarAposToque, { passive: true });
  faixaAvaliacoes.addEventListener('focus', sincronizarMovimento);
  faixaAvaliacoes.addEventListener('blur', () => requestAnimationFrame(sincronizarMovimento));
  document.addEventListener('visibilitychange', sincronizarMovimento);
  reduzir.addEventListener('change', aplicarPreferencia);
  window.addEventListener('resize', medirFaixa);
  const observadorAvaliacoes = new IntersectionObserver(([entrada]) => {
    emVista = entrada.isIntersecting;
    sincronizarMovimento();
  });
  observadorAvaliacoes.observe(faixaAvaliacoes);
  aplicarPreferencia();
}

document.getElementById('ano').textContent = new Date().getFullYear();
