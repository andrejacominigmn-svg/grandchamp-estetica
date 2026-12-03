(() => {
  const trilho = document.getElementById('galeria-trilho');
  if (!trilho) return;
  const posicao = document.querySelector('.galeria__posicao');
  const fotos = [...trilho.children];
  const mobile = window.matchMedia('(max-width: 620px)');
  const movimentoReduzido = window.matchMedia('(prefers-reduced-motion: reduce)');
  let atual = -1;
  let visor;
  let fotoAberta = 0;
  let origemFoco;
  let inicioGesto;

  function obterTituloFoto(item) {
    const cap = item.querySelector('figcaption');
    if (!cap) return '';
    const clone = cap.cloneNode(true);
    clone.querySelector('span')?.remove();
    return clone.textContent.trim();
  }

  function abrirFoto(indice) {
    if (!visor) {
      visor = document.createElement('dialog');
      visor.className = 'cinema-foto';
      visor.setAttribute('aria-label', 'Galeria de estética automotiva em tela cheia');
      visor.innerHTML = `
        <div class="cinema-foto__barra">
          <span class="cinema-foto__contador"></span>
          <div class="cinema-foto__controles-topo">
            <button class="cinema-foto__nav" data-dir="-1" type="button" aria-label="Fotografia anterior">←</button>
            <button class="cinema-foto__nav" data-dir="1" type="button" aria-label="Próxima fotografia">→</button>
            <button class="cinema-foto__fechar" type="button" aria-label="Fechar galeria">×</button>
          </div>
        </div>
        <div class="cinema-foto__palco"></div>
        <div class="cinema-foto__legenda">
          <strong></strong>
          <small>Use as setas ou deslize para navegar ↔</small>
        </div>
      `;
      document.body.append(visor);

      visor.querySelector('.cinema-foto__fechar').addEventListener('click', () => visor.close());
      visor.querySelectorAll('.cinema-foto__nav').forEach((btn) => {
        btn.addEventListener('click', () => abrirFoto(fotoAberta + Number(btn.dataset.dir)));
      });
      visor.addEventListener('click', (e) => {
        if (e.target === visor || e.target.classList.contains('cinema-foto__palco')) visor.close();
      });
      visor.addEventListener('close', () => {
        document.body.style.overflow = '';
        origemFoco?.focus({ preventScroll: true });
      });
      visor.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          e.preventDefault();
          abrirFoto(fotoAberta + (e.key === 'ArrowRight' ? 1 : -1));
        }
      });

      const palco = visor.querySelector('.cinema-foto__palco');
      palco.addEventListener('touchstart', (e) => {
        inicioGesto = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : undefined;
      }, { passive: true });
      palco.addEventListener('touchend', (e) => {
        if (!inicioGesto) return;
        const dx = e.changedTouches[0].clientX - inicioGesto.x;
        const dy = e.changedTouches[0].clientY - inicioGesto.y;
        inicioGesto = undefined;
        if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.3) {
          abrirFoto(fotoAberta + (dx < 0 ? 1 : -1));
        }
      }, { passive: true });
      palco.addEventListener('touchcancel', () => { inicioGesto = undefined; }, { passive: true });
    }

    visor.style.setProperty('--foto-entrada', indice < fotoAberta ? '-24px' : '24px');
    fotoAberta = (indice + fotos.length) % fotos.length;
    const item = fotos[fotoAberta];
    const original = item.querySelector('img');
    const imagem = document.createElement('img');
    imagem.src = item.dataset.alta || original.currentSrc || original.src;
    imagem.alt = original.alt;
    visor.querySelector('.cinema-foto__palco').replaceChildren(imagem);
    visor.querySelector('.cinema-foto__contador').textContent = `ESTÚDIO · ${String(fotoAberta + 1).padStart(2, '0')} / ${String(fotos.length).padStart(2, '0')}`;
    visor.querySelector('.cinema-foto__legenda strong').textContent = obterTituloFoto(item);

    if (!visor.open) {
      visor.showModal();
      document.body.style.overflow = 'hidden';
    }
  }

  // Adiciona botão de ampliação acessível em todos os dispositivos (Desktop, Tablet e Mobile)
  fotos.forEach((item, indice) => {
    const botao = document.createElement('button');
    botao.type = 'button';
    botao.className = 'foto__ampliar';
    botao.setAttribute('aria-label', `Ampliar foto: ${obterTituloFoto(item)}`);
    botao.addEventListener('click', () => {
      origemFoco = botao;
      abrirFoto(indice);
    });
    item.append(botao);
  });

  function atualizar() {
    if (!mobile.matches) return;
    const ponto = trilho.scrollLeft + fotos[0].offsetLeft;
    const indice = fotos.reduce((maisProxima, foto, i) =>
      Math.abs(foto.offsetLeft - ponto) < Math.abs(fotos[maisProxima].offsetLeft - ponto) ? i : maisProxima, 0);
    if (indice === atual) return;
    atual = indice;
    fotos.forEach((foto, i) => foto.classList.toggle('is-atual', i === atual));
    if (posicao) posicao.textContent = `${String(atual + 1).padStart(2, '0')} / ${String(fotos.length).padStart(2, '0')}`;
  }

  function ajustarTela() {
    if (mobile.matches) {
      trilho.tabIndex = 0;
      atualizar();
    } else {
      trilho.removeAttribute('tabindex');
      trilho.scrollLeft = 0;
      fotos.forEach((foto) => foto.classList.remove('is-atual'));
      atual = -1;
    }
  }

  trilho.addEventListener('scroll', atualizar, { passive: true });
  trilho.addEventListener('keydown', (evento) => {
    if (!mobile.matches || (evento.key !== 'ArrowLeft' && evento.key !== 'ArrowRight')) return;
    evento.preventDefault();
    const destino = fotos[atual + (evento.key === 'ArrowRight' ? 1 : -1)];
    if (destino) trilho.scrollTo({
      left: destino.offsetLeft - fotos[0].offsetLeft,
      behavior: movimentoReduzido.matches ? 'instant' : 'smooth',
    });
  });
  mobile.addEventListener('change', ajustarTela);
  window.addEventListener('resize', atualizar);
  ajustarTela();
})();
