/* =====================================================================
   PLANO B PARA A APRESENTAÇÃO
   Se a API cair, bloquear por limite de requisições ou a internet falhar,
   o dashboard usa estes dados para não ficar em branco.
   ATENÇÃO: são valores ILUSTRATIVOS e arredondados (ordem de grandeza
   das exportações de 2024), não números oficiais. A tela avisa isso.
   ===================================================================== */
const DADOS_OFFLINE = {
  paises: [
    { codigo: '160', nome: 'China', fob: 94.4e9, kg: 380e9 },
    { codigo: '249', nome: 'Estados Unidos', fob: 40.3e9, kg: 28e9 },
    { codigo: '063', nome: 'Argentina', fob: 13.8e9, kg: 9e9 },
    { codigo: '573', nome: 'Países Baixos (Holanda)', fob: 11.9e9, kg: 22e9 },
    { codigo: '245', nome: 'Espanha', fob: 9.9e9, kg: 14e9 },
    { codigo: '741', nome: 'Singapura', fob: 8.0e9, kg: 12e9 },
    { codigo: '158', nome: 'Chile', fob: 6.6e9, kg: 8e9 },
    { codigo: '493', nome: 'México', fob: 7.6e9, kg: 6e9 },
    { codigo: '361', nome: 'Índia', fob: 5.4e9, kg: 9e9 },
    { codigo: '023', nome: 'Alemanha', fob: 5.4e9, kg: 4e9 },
    { codigo: '000', nome: 'Demais países', fob: 133.7e9, kg: 250e9 }
  ],
  produtos: [
    { nome: 'Óleos brutos de petróleo', fob: 44.8e9, kg: 95e9 },
    { nome: 'Soja', fob: 42.9e9, kg: 98e9 },
    { nome: 'Minérios de ferro e seus concentrados', fob: 29.8e9, kg: 390e9 },
    { nome: 'Açúcares de cana', fob: 18.6e9, kg: 38e9 },
    { nome: 'Café não torrado', fob: 11.3e9, kg: 2.8e9 },
    { nome: 'Farelo de soja', fob: 10.1e9, kg: 23e9 },
    { nome: 'Carne bovina congelada', fob: 9.9e9, kg: 2.2e9 },
    { nome: 'Milho', fob: 7.6e9, kg: 38e9 },
    { nome: 'Celulose', fob: 7.4e9, kg: 19e9 },
    { nome: 'Carnes de aves', fob: 7.3e9, kg: 4.3e9 }
  ]
};
