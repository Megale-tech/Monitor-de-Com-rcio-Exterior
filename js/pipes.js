/* =====================================================================
   PIPES — funções de formatação (mesma ideia dos "pipes" do Angular:
   recebem um valor cru e devolvem o texto pronto para a tela).
   Tudo usa Intl.NumberFormat, nativo do navegador.
   ===================================================================== */
const Pipes = (() => {
  const usdInteiro = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
  const usdCentavos = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'USD', minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const inteiro = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 });
  const umaCasa = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

  /** 94_412_000_000 -> "US$ 94,4 bi" (para cards e gráficos) */
  function dolarCompacto(valor) {
    const v = Number(valor) || 0;
    const abs = Math.abs(v);
    if (abs >= 1e9) return `US$ ${umaCasa.format(v / 1e9)} bi`;
    if (abs >= 1e6) return `US$ ${umaCasa.format(v / 1e6)} mi`;
    if (abs >= 1e3) return `US$ ${umaCasa.format(v / 1e3)} mil`;
    return usdInteiro.format(v);
  }

  /** 94412000000 -> "US$ 94.412.000.000" (valor por extenso, para tabela) */
  function dolar(valor) {
    return usdInteiro.format(Number(valor) || 0);
  }

  /** 0.4567 -> "US$ 0,46" (preço por kg) */
  function dolarPorKg(fob, kg) {
    const k = Number(kg);
    if (!k) return '—';
    return usdCentavos.format(Number(fob) / k);
  }

  /** 123456789 -> "123,5 mil t" (escolhe a unidade mais legível) */
  function pesoCompacto(kg) {
    const v = Number(kg) || 0;
    const t = v / 1000;
    if (t >= 1e6) return `${umaCasa.format(t / 1e6)} mi t`;
    if (t >= 1e3) return `${umaCasa.format(t / 1e3)} mil t`;
    if (t >= 1) return `${umaCasa.format(t)} t`;
    return `${inteiro.format(v)} kg`;
  }

  /** 123456789 -> "123.456.789 kg" */
  function kg(valor) {
    return `${inteiro.format(Number(valor) || 0)} kg`;
  }

  /** 0.2834 -> "28,3%" */
  function percentual(fracao) {
    return `${umaCasa.format((Number(fracao) || 0) * 100)}%`;
  }

  /** "2026-12-04" -> "04/12/2026" */
  function data(iso) {
    if (!iso) return '';
    const [a, m, d] = String(iso).split('-');
    return `${d}/${m}/${a}`;
  }

  /** "SOJA, MESMO TRITURADA" -> "Soja, mesmo triturada" */
  function capitalizar(texto) {
    const t = String(texto || '').trim().toLowerCase();
    return t.charAt(0).toUpperCase() + t.slice(1);
  }

  /** Corta textos longos sem quebrar o layout */
  function truncar(texto, max = 60) {
    const t = String(texto || '');
    return t.length > max ? t.slice(0, max - 1).trimEnd() + '…' : t;
  }

  /** Escapa HTML para inserir texto da API com segurança no innerHTML */
  function seguro(texto) {
    return String(texto ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  return { dolarCompacto, dolar, dolarPorKg, pesoCompacto, kg, percentual, data, capitalizar, truncar, seguro };
})();
