/* =====================================================================
   GRÁFICOS FEITOS À MÃO EM SVG (sem biblioteca)
   - pizza(): gráfico de rosca com fatias clicáveis
   - barras(): barras horizontais para o ranking de produtos
   ===================================================================== */
const Graficos = (() => {
  const SVG = 'http://www.w3.org/2000/svg';
  const CORES = ['#0b6e4f', '#2a9d8f', '#e9c46a', '#f4a261', '#e76f51', '#264653', '#8ab17d', '#b56576', '#6d597a', '#457b9d'];
  const COR_OUTROS = '#b8c2cc';
  const tooltip = () => document.getElementById('tooltip');

  function el(tag, attrs = {}) {
    const n = document.createElementNS(SVG, tag);
    Object.entries(attrs).forEach(([k, v]) => n.setAttribute(k, v));
    return n;
  }

  /** Converte ângulo em ponto no círculo (0 rad = topo, sentido horário) */
  function ponto(cx, cy, r, ang) {
    return [cx + r * Math.sin(ang), cy - r * Math.cos(ang)];
  }

  /** Caminho de uma fatia de rosca entre os ângulos a0 e a1 */
  function arco(cx, cy, rExt, rInt, a0, a1) {
    const grande = a1 - a0 > Math.PI ? 1 : 0;
    const [x0, y0] = ponto(cx, cy, rExt, a0);
    const [x1, y1] = ponto(cx, cy, rExt, a1);
    const [x2, y2] = ponto(cx, cy, rInt, a1);
    const [x3, y3] = ponto(cx, cy, rInt, a0);
    return `M${x0},${y0} A${rExt},${rExt} 0 ${grande} 1 ${x1},${y1} L${x2},${y2} A${rInt},${rInt} 0 ${grande} 0 ${x3},${y3} Z`;
  }

  function mostrarTooltip(evento, html) {
    const t = tooltip();
    t.innerHTML = html;
    t.hidden = false;
    t.style.left = `${evento.clientX + 14}px`;
    t.style.top = `${evento.clientY + 14}px`;
  }
  function esconderTooltip() { tooltip().hidden = true; }

  /**
   * @param {HTMLElement} alvo  div onde o SVG é desenhado
   * @param {HTMLElement} legenda ul da legenda
   * @param {Array} fatias [{nome, valor, kg, codigo, outros?}]
   * @param {object} op { selecionado, aoClicar(fatia), titulo }
   */
  function pizza(alvo, legenda, fatias, op = {}) {
    alvo.innerHTML = '';
    legenda.innerHTML = '';
    const total = fatias.reduce((s, f) => s + f.valor, 0);
    if (!total) { alvo.innerHTML = '<p class="vazio">Sem dados para o período.</p>'; return; }

    const tam = 300, c = tam / 2, rExt = 140, rInt = 84;
    const svg = el('svg', { viewBox: `0 0 ${tam} ${tam}`, role: 'img', 'aria-label': 'Gráfico de participação por país' });

    let angulo = 0;
    fatias.forEach((f, i) => {
      const fracao = f.valor / total;
      const a0 = angulo;
      const a1 = angulo + Math.max(fracao * Math.PI * 2, 0.0001);
      angulo = a1;
      const cor = f.outros ? COR_OUTROS : CORES[i % CORES.length];
      f.cor = cor;

      // fatia única (100%) precisa de um pequeno ajuste para o arco fechar
      const caminho = el('path', { d: arco(c, c, rExt, rInt, a0, fracao >= 0.9999 ? a1 - 0.0001 : a1), fill: cor, class: 'fatia', tabindex: f.outros ? -1 : 0 });
      if (op.selecionado && op.selecionado === f.nome) caminho.classList.add('fatia--ativa');
      if (op.selecionado && op.selecionado !== f.nome) caminho.classList.add('fatia--apagada');

      const info = `<strong>${Pipes.seguro(f.nome)}</strong><br>${Pipes.dolarCompacto(f.valor)} · ${Pipes.percentual(fracao)}<br>${Pipes.pesoCompacto(f.kg)}`;
      caminho.addEventListener('mousemove', e => mostrarTooltip(e, info));
      caminho.addEventListener('mouseleave', esconderTooltip);
      if (!f.outros && op.aoClicar) {
        caminho.addEventListener('click', () => { esconderTooltip(); op.aoClicar(f); });
        caminho.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') op.aoClicar(f); });
      }
      svg.appendChild(caminho);

      // legenda
      const li = document.createElement('li');
      li.className = 'legenda__item' + (f.outros ? ' legenda__item--outros' : '');
      if (op.selecionado === f.nome) li.classList.add('legenda__item--ativo');
      li.innerHTML = `<span class="legenda__cor" style="background:${cor}"></span>
        <span class="legenda__nome">${Pipes.seguro(f.nome)}</span>
        <span class="legenda__pct">${Pipes.percentual(fracao)}</span>`;
      if (!f.outros && op.aoClicar) li.addEventListener('click', () => op.aoClicar(f));
      legenda.appendChild(li);
    });

    // texto central
    const t1 = el('text', { x: c, y: c - 6, class: 'pizza__centro-valor', 'text-anchor': 'middle' });
    t1.textContent = Pipes.dolarCompacto(total);
    const t2 = el('text', { x: c, y: c + 16, class: 'pizza__centro-rotulo', 'text-anchor': 'middle' });
    t2.textContent = op.titulo || 'total';
    svg.append(t1, t2);

    alvo.appendChild(svg);
  }

  /**
   * Barras horizontais em HTML/CSS (mais fácil de ler nomes longos que SVG).
   * @param {Array} itens [{nome, fob, kg}]
   */
  function barras(alvo, itens, totalGeral) {
    alvo.innerHTML = '';
    if (!itens.length) { alvo.innerHTML = '<p class="vazio">Sem produtos para exibir.</p>'; return; }
    const max = itens[0].fob || 1;
    const total = totalGeral || itens.reduce((s, i) => s + i.fob, 0);

    itens.forEach((item, i) => {
      const linha = document.createElement('div');
      linha.className = 'barra';
      linha.style.setProperty('--largura', `${(item.fob / max) * 100}%`);
      linha.style.setProperty('--atraso', `${i * 40}ms`);
      linha.innerHTML = `
        <div class="barra__topo">
          <span class="barra__nome" title="${Pipes.seguro(item.nome)}">${i + 1}. ${Pipes.seguro(Pipes.truncar(Pipes.capitalizar(item.nome), 70))}</span>
          <span class="barra__valor">${Pipes.dolarCompacto(item.fob)}</span>
        </div>
        <div class="barra__trilho"><div class="barra__preenchimento"></div></div>
        <small class="barra__detalhe">${Pipes.pesoCompacto(item.kg)} · ${Pipes.dolarPorKg(item.fob, item.kg)}/kg · ${Pipes.percentual(item.fob / total)} do total</small>`;
      alvo.appendChild(linha);
    });
  }

  return { pizza, barras };
})();
