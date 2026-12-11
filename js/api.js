/* =====================================================================
   SERVIÇO DA API COMEX STAT
   Documentação: https://api-comexstat.mdic.gov.br/docs
   - GET  /general/dates/updated  -> última atualização dos dados
   - GET  /tables/countries       -> tabela de países (código + nome)
   - POST /general                -> consulta agregada (o coração do app)
   ===================================================================== */
const ComexAPI = (() => {
  const BASE = 'https://api-comexstat.mdic.gov.br';
  const cache = new Map(); // evita repetir a mesma consulta (a API tem limite de requisições)

  const esperar = ms => new Promise(r => setTimeout(r, ms));

  /** fetch com timeout + 1 nova tentativa se a API pedir para esperar (HTTP 429) */
  async function requisitar(caminho, opcoes = {}, tentativa = 1) {
    const controle = new AbortController();
    const timer = setTimeout(() => controle.abort(), 30000);
    try {
      const resp = await fetch(BASE + caminho, { ...opcoes, signal: controle.signal });
      if (resp.status === 429 && tentativa < 3) {
        await esperar(10000); // a própria API diz: "tente novamente em 10 segundos"
        return requisitar(caminho, opcoes, tentativa + 1);
      }
      if (!resp.ok) throw new Error(`A API respondeu ${resp.status}`);
      const json = await resp.json();
      if (json.success === false) throw new Error(json.message || 'Consulta recusada pela API');
      return json.data;
    } finally {
      clearTimeout(timer);
    }
  }

  async function comCache(chave, buscar) {
    if (cache.has(chave)) return cache.get(chave);
    const promessa = buscar().catch(erro => { cache.delete(chave); throw erro; });
    cache.set(chave, promessa);
    return promessa;
  }

  /** { updated: '2026-12-04', year: '2026', monthNumber: '11' } */
  function ultimaAtualizacao() {
    return comCache('atualizacao', () => requisitar('/general/dates/updated'));
  }

  /** Map nome -> código (ex.: 'China' -> '160'), usado para filtrar por país */
  function tabelaPaises() {
    return comCache('paises', async () => {
      const dados = await requisitar('/tables/countries?language=pt');
      const mapa = new Map();
      (dados.list || []).forEach(p => mapa.set(normalizar(p.text), p.id));
      return mapa;
    });
  }

  /**
   * Consulta agregada.
   * @param {object} p { fluxo, ano, mesFinal, detalhe, filtros }
   * Retorna [{ nome, codigo, fob, kg }] já ordenado por valor.
   */
  function consultar({ fluxo, ano, mesFinal = 12, detalhe, filtros = [] }) {
    const corpo = {
      flow: fluxo,
      monthDetail: false,
      period: { from: `${ano}-01`, to: `${ano}-${String(mesFinal).padStart(2, '0')}` },
      filters: filtros,
      details: [detalhe],
      metrics: ['metricFOB', 'metricKG']
    };
    const chave = JSON.stringify(corpo);

    return comCache(chave, async () => {
      const dados = await requisitar('/general?language=pt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(corpo)
      });
      return (dados.list || [])
        .map(item => ({
          nome: extrairNome(item, detalhe),
          codigo: extrairCodigo(item, detalhe),
          fob: Number(item.metricFOB) || 0,
          kg: Number(item.metricKG) || 0
        }))
        .sort((a, b) => b.fob - a.fob);
    });
  }

  /* --- helpers: a resposta traz o nome no campo do detalhe (ex.: "country")
         e às vezes um código em "<detalhe>Code" / "co<Detalhe>". Lemos de
         forma tolerante para não quebrar se a API mudar a chave. --- */
  function extrairNome(item, detalhe) {
    if (item[detalhe]) return String(item[detalhe]);
    const chave = Object.keys(item).find(k =>
      !k.startsWith('metric') && !/code$|^co[A-Z]|^year$|^month/i.test(k) && typeof item[k] === 'string' && isNaN(item[k]));
    return chave ? item[chave] : 'Não identificado';
  }

  function extrairCodigo(item, detalhe) {
    const cap = detalhe.charAt(0).toUpperCase() + detalhe.slice(1);
    return item[`${detalhe}Code`] ?? item[`co${cap}`] ?? item[`id${cap}`] ?? null;
  }

  function normalizar(texto) {
    return String(texto || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
  }

  return { ultimaAtualizacao, tabelaPaises, consultar, normalizar };
})();
