/* Iluminação especular de estúdio no cursor (Desktop) e anel sutil de luz ao toque (Mobile).
   Substitui o antigo rastro de manchas d'água para preservar a nitidez de verniz recém-polido. */

(() => {
  const ponteiroFino = window.matchMedia('(any-hover: hover) and (any-pointer: fine) and (prefers-reduced-motion: no-preference)');
  let camada;
  let foco;
  let alvoX = window.innerWidth * 0.5;
  let alvoY = window.innerHeight * 0.35;
  let atualX = alvoX;
  let atualY = alvoY;
  let quadro = 0;

  function garantirCamada() {
    if (camada) return;
    camada = document.createElement('div');
    camada.className = 'luz-estudio';
    camada.setAttribute('aria-hidden', 'true');
    foco = document.createElement('div');
    foco.className = 'luz-estudio__foco';
    camada.append(foco);
    document.body.append(camada);
  }

  function animar() {
    quadro = 0;
    if (!ponteiroFino.matches || !foco) return;
    atualX += (alvoX - atualX) * 0.14;
    atualY += (alvoY - atualY) * 0.14;
    foco.style.transform = `translate3d(${atualX.toFixed(1)}px, ${atualY.toFixed(1)}px, 0)`;
    if (Math.hypot(alvoX - atualX, alvoY - atualY) > 0.4) {
      quadro = requestAnimationFrame(animar);
    }
  }

  window.addEventListener('pointermove', (ev) => {
    if (!ponteiroFino.matches || ev.pointerType !== 'mouse') return;
    garantirCamada();
    camada.classList.add('is-ativa');
    alvoX = ev.clientX;
    alvoY = ev.clientY;
    if (!quadro) quadro = requestAnimationFrame(animar);
  }, { passive: true });

  window.addEventListener('pointerout', (ev) => {
    if (!ev.relatedTarget && camada) camada.classList.remove('is-ativa');
  }, { passive: true });

  ponteiroFino.addEventListener('change', () => {
    if (!ponteiroFino.matches && camada) camada.classList.remove('is-ativa');
  });
})();

(() => {
  const toqueMobile = window.matchMedia('(max-width: 620px) and (prefers-reduced-motion: no-preference)');
  let inicioToque;

  document.addEventListener('touchstart', (ev) => {
    if (!toqueMobile.matches || ev.touches.length !== 1) return;
    inicioToque = { x: ev.touches[0].clientX, y: ev.touches[0].clientY, t: performance.now() };
  }, { passive: true });

  document.addEventListener('touchend', (ev) => {
    if (!toqueMobile.matches || !inicioToque) return;
    const toque = ev.changedTouches[0];
    const dist = Math.hypot(toque.clientX - inicioToque.x, toque.clientY - inicioToque.y);
    const duracao = performance.now() - inicioToque.t;
    inicioToque = undefined;
    // Emite o pulso de luz apenas em toques intencionais, nunca durante rolagem
    if (dist > 12 || duracao > 350) return;

    const anel = document.createElement('span');
    anel.className = 'toque-luz';
    anel.setAttribute('aria-hidden', 'true');
    anel.style.left = `${toque.clientX}px`;
    anel.style.top = `${toque.clientY}px`;
    anel.addEventListener('animationend', () => anel.remove(), { once: true });
    document.body.append(anel);
  }, { passive: true });
})();
