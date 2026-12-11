/* =====================================================================
   APP — estado da tela, eventos e renderização
   ===================================================================== */
(() => {
  const $ = id => document.getElementById(id);
  const DESTAQUES = [
    { busca: 'china', iso: 'cn', rotulo: 'China' },
    { busca: 'estados unidos', iso: 'us', rotulo: 'Estados Unidos' },
    { busca: 'argentina', iso: 'ar', rotulo: 'Argentina' }
  ];

  // Bandeiras desenhadas em SVG: o Windows não exibe emoji de bandeira (mostra só "CN", "US"...)
  // e assim não dependemos de nenhum site externo.
  const SVG_BANDEIRAS = {
    cn: `<rect width="30" height="20" fill="#de2910"/>
         <polygon fill="#ffde00" points="5,2.2 5.9,4.9 8.8,4.9 6.5,6.6 7.3,9.3 5,7.6 2.7,9.3 3.5,6.6 1.2,4.9 4.1,4.9"/>
         <circle cx="10" cy="2.5" r=".8" fill="#ffde00"/><circle cx="12" cy="4.5" r=".8" fill="#ffde00"/>
         <circle cx="12" cy="7.5" r=".8" fill="#ffde00"/><circle cx="10" cy="9.5" r=".8" fill="#ffde00"/>`,
    us: `<rect width="30" height="20" fill="#fff"/>
         ${[0, 2, 4, 6, 8, 10, 12].map(i => `<rect y="${i * 20 / 13}" width="30" height="${20 / 13}" fill="#b22234"/>`).join('')}
         <rect width="13" height="${20 * 7 / 13}" fill="#3c3b6e"/>`,
    ar: `<rect width="30" height="20" fill="#74acdf"/><rect y="6.67" width="30" height="6.67" fill="#fff"/>
         <circle cx="15" cy="10" r="2" fill="#f6b40e"/>`
  };
  const bandeira = d => `<svg class="destaque__bandeira" viewBox="0 0 30 20" aria-hidden="true">${SVG_BANDEIRAS[d.iso]}</svg>`;

  const estado = {
    ano: null,
    fluxo: 'export',
    fatias: 8,
    atualizacao: null,     // { updated, year, monthNumber }
    paises: [],            // [{ nome, codigo, fob, kg }]
    totalFob: 0,
    totalKg: 0,
    paisSelecionado: null, // { nome, codigo }
    offline: false,
    carregandoId: 0        // evita que uma resposta antiga sobrescreva uma nova
  };

  /* ---------------- INICIALIZAÇÃO ---------------- */
  async function iniciar() {
    ligarEventos();
    try {
      estado.atualizacao = await ComexAPI.ultimaAtualizacao();
    } catch {
      estado.atualizacao = null;
    }
    montarAnos();
    carregar();
  }

  function montarAnos() {
    const anoAtual = Number(estado.atualizacao?.year) || new Date().getFullYear();
    const sel = $('filtro-ano');
    sel.innerHTML = '';
    for (let a = anoAtual; a >= 2010; a--) {
      const parcial = estado.atualizacao && a === anoAtual && Number(estado.atualizacao.monthNumber) < 12;
      sel.add(new Option(parcial ? `${a} (até mês ${estado.atualizacao.monthNumber})` : String(a), a));
    }
    // padrão: último ano fechado (dá uma visão mais justa que um ano pela metade)
    const anoParcial = !estado.atualizacao || Number(estado.atualizacao.monthNumber) < 12;
    estado.ano = anoParcial ? anoAtual - 1 : anoAtual;
    sel.value = estado.ano;
    if (estado.atualizacao) $('ultima-atualizacao').textContent = `Dados atualizados em ${Pipes.data(estado.atualizacao.updated)}`;
  }

  function ligarEventos() {
    $('filtro-ano').addEventListener('change', e => { estado.ano = Number(e.target.value); estado.paisSelecionado = null; carregar(); });
    $('filtro-fatias').addEventListener('change', e => { estado.fatias = Number(e.target.value); renderizarPizza(); });
    $('btn-atualizar').addEventListener('click', () => carregar());
    $('btn-limpar-pais').addEventListener('click', () => selecionarPais(null));
    $('busca-pais').addEventListener('input', renderizarTabela);

    document.querySelectorAll('.alternador__opcao').forEach(botao => {
      botao.addEventListener('click', () => {
        document.querySelectorAll('.alternador__opcao').forEach(b => { b.classList.remove('ativo'); b.setAttribute('aria-checked', 'false'); });
        botao.classList.add('ativo');
        botao.setAttribute('aria-checked', 'true');
        estado.fluxo = botao.dataset.fluxo;
        estado.paisSelecionado = null;
        carregar();
      });
    });
  }

  /* ---------------- CARREGAMENTO ---------------- */
  function mesFinal() {
    const a = estado.atualizacao;
    return a && Number(a.year) === estado.ano ? Number(a.monthNumber) : 12;
  }

  async function carregar() {
    const id = ++estado.carregandoId;
    definirStatus('carregando', 'Consultando a API…');
    mostrarCarregando();

    try {
      const paises = await ComexAPI.consultar({ fluxo: estado.fluxo, ano: estado.ano, mesFinal: mesFinal(), detalhe: 'country' });
      if (id !== estado.carregandoId) return;
      if (!paises.length) throw new Error('A API não retornou dados para esse período');
      aplicarPaises(paises, false);
      definirStatus('ok', 'Dados ao vivo · API Comex Stat');
      esconderAviso();
    } catch (erro) {
      if (id !== estado.carregandoId) return;
      console.warn('Falha na API, usando dados offline:', erro);
      aplicarPaises(DADOS_OFFLINE.paises.map(p => ({ ...p })).sort((a, b) => (a.codigo === '000') - (b.codigo === '000') || b.fob - a.fob), true);
      definirStatus('erro', 'Modo offline');
      mostrarAviso(`Não consegui falar com a API (${erro.message}). Mostrando dados ILUSTRATIVOS de exportação para a tela não ficar vazia — não use esses números como oficiais.`);
    }
    renderizarTudo();
    carregarProdutos(id);
  }

  function aplicarPaises(lista, offline) {
    estado.offline = offline;
    estado.paises = lista;
    estado.totalFob = lista.reduce((s, p) => s + p.fob, 0);
    estado.totalKg = lista.reduce((s, p) => s + p.kg, 0);
  }

  async function carregarProdutos(id = estado.carregandoId) {
    const alvo = $('grafico-produtos');
    const pais = estado.paisSelecionado;
    $('titulo-produtos').textContent = pais
      ? `Produtos ${estado.fluxo === 'export' ? 'exportados para' : 'importados de'} ${pais.nome}`
      : `Principais produtos ${estado.fluxo === 'export' ? 'exportados' : 'importados'}`;
    $('btn-limpar-pais').hidden = !pais;

    if (estado.offline) {
      Graficos.barras(alvo, pais ? [] : DADOS_OFFLINE.produtos, estado.totalFob);
      if (pais) alvo.innerHTML = '<p class="vazio">Detalhe por país só funciona com a API online.</p>';
      return;
    }

    alvo.innerHTML = esqueletoBarras();
    try {
      const filtros = [];
      if (pais) {
        const codigo = pais.codigo ?? (await ComexAPI.tabelaPaises()).get(ComexAPI.normalizar(pais.nome));
        if (!codigo) throw new Error('código do país não encontrado');
        filtros.push({ filter: 'country', values: [Number(codigo)] });
      }
      // "heading" = Posição SH4 do Sistema Harmonizado (ex.: 1201 Soja)
      const produtos = await ComexAPI.consultar({ fluxo: estado.fluxo, ano: estado.ano, mesFinal: mesFinal(), detalhe: 'heading', filtros });
      if (id !== estado.carregandoId) return;
      const total = produtos.reduce((s, p) => s + p.fob, 0);
      Graficos.barras(alvo, produtos.slice(0, 10), total);
    } catch (erro) {
      if (id !== estado.carregandoId) return;
      alvo.innerHTML = `<p class="vazio">Não deu para carregar os produtos (${Pipes.seguro(erro.message)}). <button class="link" id="tentar-produtos">Tentar de novo</button></p>`;
      $('tentar-produtos').addEventListener('click', () => carregarProdutos());
    }
  }

  function selecionarPais(fatia) {
    estado.paisSelecionado = fatia ? { nome: fatia.nome, codigo: fatia.codigo } : null;
    renderizarPizza();
    renderizarDestaques();
    carregarProdutos();
    if (fatia) $('grafico-produtos').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  /* ---------------- RENDERIZAÇÃO ---------------- */
  function renderizarTudo() {
    renderizarKpis();
    renderizarDestaques();
    renderizarPizza();
    renderizarTabela();
  }

  function renderizarKpis() {
    $('kpi-fob').textContent = Pipes.dolarCompacto(estado.totalFob);
    $('kpi-fob-extenso').textContent = Pipes.dolar(estado.totalFob);
    $('kpi-kg').textContent = Pipes.pesoCompacto(estado.totalKg);
    $('kpi-kg-extenso').textContent = Pipes.kg(estado.totalKg);
    $('kpi-preco').textContent = Pipes.dolarPorKg(estado.totalFob, estado.totalKg);
    $('kpi-paises').textContent = estado.offline ? '—' : estado.paises.length;
  }

  function renderizarDestaques() {
    const area = $('destaques');
    area.innerHTML = '';
    DESTAQUES.forEach(d => {
      const indice = estado.paises.findIndex(p => ComexAPI.normalizar(p.nome).startsWith(d.busca));
      const pais = estado.paises[indice];
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'destaque';
      if (!pais) {
        card.disabled = true;
        card.innerHTML = `${bandeira(d)}<div><h3>${d.rotulo}</h3><p>Sem registro no período</p></div>`;
      } else {
        const fatia = pais.fob / estado.totalFob;
        if (estado.paisSelecionado?.nome === pais.nome) card.classList.add('destaque--ativo');
        card.innerHTML = `
          ${bandeira(d)}
          <div class="destaque__corpo">
            <h3>${d.rotulo} <small>${indice + 1}º no ranking</small></h3>
            <strong>${Pipes.dolarCompacto(pais.fob)}</strong>
            <div class="destaque__trilho"><span style="width:${(fatia * 100).toFixed(1)}%"></span></div>
            <p>${Pipes.percentual(fatia)} do total · ${Pipes.pesoCompacto(pais.kg)}</p>
          </div>`;
        card.addEventListener('click', () => selecionarPais(estado.paisSelecionado?.nome === pais.nome ? null : pais));
      }
      area.appendChild(card);
    });
  }

  function renderizarPizza() {
    const topo = estado.paises.filter(p => p.codigo !== '000').slice(0, estado.fatias);
    const resto = estado.totalFob - topo.reduce((s, p) => s + p.fob, 0);
    const restoKg = estado.totalKg - topo.reduce((s, p) => s + p.kg, 0);
    const fatias = topo.map(p => ({ nome: p.nome, codigo: p.codigo, valor: p.fob, kg: p.kg }));
    if (resto > 0) fatias.push({ nome: 'Outros países', valor: resto, kg: restoKg, outros: true });

    Graficos.pizza($('grafico-pizza'), $('legenda-pizza'), fatias, {
      selecionado: estado.paisSelecionado?.nome,
      titulo: estado.offline ? 'dados ilustrativos' : `${estado.fluxo === 'export' ? 'exportado' : 'importado'} em ${estado.ano}`,
      aoClicar: fatia => selecionarPais(estado.paisSelecionado?.nome === fatia.nome ? null : fatia)
    });
  }

  function renderizarTabela() {
    const termo = ComexAPI.normalizar($('busca-pais').value);
    const corpo = $('tabela-paises');
    const linhas = estado.paises
      .map((p, i) => ({ ...p, posicao: i + 1 }))
      .filter(p => !termo || ComexAPI.normalizar(p.nome).includes(termo));

    if (!linhas.length) {
      corpo.innerHTML = `<tr><td colspan="6" class="vazio">Nenhum país encontrado para “${Pipes.seguro($('busca-pais').value)}”.</td></tr>`;
      return;
    }
    corpo.innerHTML = linhas.map(p => `
      <tr>
        <td>${p.posicao}</td>
        <td>${Pipes.seguro(p.nome)}</td>
        <td class="num">${Pipes.dolar(p.fob)}</td>
        <td class="num">${Pipes.kg(p.kg)}</td>
        <td class="num">${Pipes.dolarPorKg(p.fob, p.kg)}</td>
        <td class="num">
          <span class="participacao"><span style="width:${((p.fob / estado.totalFob) * 100).toFixed(2)}%"></span></span>
          ${Pipes.percentual(p.fob / estado.totalFob)}
        </td>
      </tr>`).join('');
  }

  /* ---------------- ESTADOS VISUAIS ---------------- */
  function definirStatus(tipo, texto) {
    const s = $('status-api');
    s.className = `selo selo--${tipo}`;
    s.textContent = texto;
  }

  function mostrarAviso(texto) { const a = $('aviso'); a.textContent = texto; a.hidden = false; }
  function esconderAviso() { $('aviso').hidden = true; }

  function esqueletoBarras() {
    return Array.from({ length: 6 }, () => '<div class="esqueleto esqueleto--barra"></div>').join('');
  }

  function mostrarCarregando() {
    ['kpi-fob', 'kpi-kg', 'kpi-preco', 'kpi-paises'].forEach(id => { $(id).innerHTML = '<span class="esqueleto esqueleto--texto"></span>'; });
    $('grafico-pizza').innerHTML = '<div class="esqueleto esqueleto--circulo"></div>';
    $('legenda-pizza').innerHTML = '';
    $('grafico-produtos').innerHTML = esqueletoBarras();
    $('tabela-paises').innerHTML = '<tr><td colspan="6"><div class="esqueleto esqueleto--texto"></div></td></tr>';
  }

  document.addEventListener('DOMContentLoaded', iniciar);
})();
