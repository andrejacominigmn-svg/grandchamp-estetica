(() => {
  const mobile = matchMedia('(max-width: 620px)');
  const reduzido = matchMedia('(prefers-reduced-motion: reduce)');
  const foto = document.querySelector('#processo .processo__foto');
  const processo = document.querySelector('#processo');
  const passos = [...processo.querySelectorAll('.passo')];
  const cena = foto?.querySelector('.processo__cena');
  const cenaEtapa = foto?.querySelector('.processo__cena-etapa');
  const cenaTitulo = foto?.querySelector('.processo__cena-titulo');
  const galeria = document.querySelector('.galeria');
  const fotos = [...galeria.children];
  const pacotes = document.querySelector('.pacotes');
  const cards = [...pacotes.children];

  let quadro = 0;
  let etapa = -1;

  const ativo = () => mobile.matches && !reduzido.matches;
  const limitar = (n, min, max) => Math.max(min, Math.min(max, n));

  function renderizar() {
    quadro = 0;
    if (!ativo() || document.hidden) return;
    const altura = innerHeight;

    const area = processo.getBoundingClientRect();
    if (area.top < altura && area.bottom > 0 && foto) {
      const fotoRect = foto.getBoundingClientRect();
      const foco = Math.max(altura * .66, fotoRect.bottom + 65);
      const indice = Math.max(0, passos.findLastIndex((p) => p.getBoundingClientRect().top < foco));
      foto.style.setProperty('--cena-paralaxe', `${limitar((altura * .5 - fotoRect.top) * .025, -8, 8).toFixed(1)}px`);
      if (etapa !== indice) {
        etapa = indice;
        if (cenaEtapa && cenaTitulo && cena) {
          cenaEtapa.textContent = `ETAPA 0${indice + 1} / 0${passos.length} · O CUIDADO EM ETAPAS`;
          cenaTitulo.textContent = passos[indice].querySelector('h3').textContent;
          cena.style.setProperty('--cena-avanco', ((indice + 1) / passos.length).toFixed(2));
        }
      }
    }

    const retGaleria = galeria.getBoundingClientRect();
    if (retGaleria.top < altura && retGaleria.bottom > 0) {
      const centro = retGaleria.left + retGaleria.width * .5;
      fotos.forEach((item) => {
        const r = item.getBoundingClientRect();
        if (r.right < 0 || r.left > innerWidth) return;
        const distancia = limitar((r.left + r.width * .5 - centro) / r.width, -1, 1);
        item.style.setProperty('--cinema-x', `${(distancia * -12).toFixed(1)}px`);
        item.style.setProperty('--cinema-zoom', (1.055 + Math.abs(distancia) * .055).toFixed(3));
      });
    }

    const retPacotes = pacotes.getBoundingClientRect();
    if (retPacotes.top < altura && retPacotes.bottom > 0) {
      cards.forEach((item) => {
        const r = item.getBoundingClientRect();
        item.style.setProperty('--presenca-pacote', limitar(1 - Math.abs(r.left - retPacotes.left) / r.width, 0, 1).toFixed(2));
      });
    }
  }

  function agendar() {
    if (ativo() && !quadro && !document.hidden) quadro = requestAnimationFrame(renderizar);
  }

  function configurar() {
    const habilitado = ativo();
    document.documentElement.classList.toggle('mobile-cinema', habilitado);
    if (!habilitado) {
      cancelAnimationFrame(quadro);
      quadro = 0;
      etapa = -1;
      foto?.style.removeProperty('--cena-paralaxe');
      fotos.forEach((item) => {
        item.style.removeProperty('--cinema-x');
        item.style.removeProperty('--cinema-zoom');
      });
      cards.forEach((item) => item.style.removeProperty('--presenca-pacote'));
    }
    agendar();
  }

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries) => {
      if (ativo()) entries.forEach((e) => { if (e.isIntersecting) e.target.classList.add('cinema--vista'); });
    }, { threshold: .06 });
    document.querySelectorAll('.secao').forEach((s) => observer.observe(s));
  }

  addEventListener('scroll', agendar, { passive: true });
  galeria.addEventListener('scroll', agendar, { passive: true });
  pacotes.addEventListener('scroll', agendar, { passive: true });
  addEventListener('resize', agendar);
  document.addEventListener('visibilitychange', agendar);
  mobile.addEventListener('change', configurar);
  reduzido.addEventListener('change', configurar);
  configurar();
})();
