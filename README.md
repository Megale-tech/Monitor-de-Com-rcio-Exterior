# Monitor de Comércio Exterior (Comex Stat)

Dashboard em **HTML5 + CSS3 + JavaScript puro** que mostra para onde o Brasil exporta e quais produtos vende, com dados oficiais da API Comex Stat (MDIC/Secex).

## Como rodar
1. Abra a pasta no VS Code.
2. Clique com o botão direito em `index.html` → **Open with Live Server** (extensão "Live Server").
   - Também abre com duplo clique no arquivo, mas pelo Live Server é mais garantido.
3. Precisa de internet para os dados ao vivo. Sem API, o app entra em **modo offline** com dados ilustrativos (e avisa na tela).

## Estrutura
```
comex-monitor/
├── index.html            estrutura da página
├── css/style.css         visual (Grid, Flexbox, variáveis CSS, animações, responsivo)
└── js/
    ├── pipes.js          "pipes" de formatação: US$, kg/toneladas, %, US$/kg, datas
    ├── api.js            comunicação com a API (fetch, cache, nova tentativa, timeout)
    ├── graficos.js       gráfico de pizza (rosca) em SVG e barras — sem biblioteca
    ├── dados-offline.js  plano B ilustrativo caso a API caia na apresentação
    └── app.js            estado da tela, eventos e renderização
```

## Endpoints usados
| Método | Rota | Para quê |
|---|---|---|
| GET | `/general/dates/updated` | data da última atualização e último mês disponível |
| GET | `/tables/countries` | código de cada país (para filtrar produtos por país) |
| POST | `/general` | consulta agregada: `details: ["country"]` (países) e `["heading"]` (produtos SH4) |

Exemplo de corpo enviado:
```json
{
  "flow": "export",
  "monthDetail": false,
  "period": { "from": "2025-01", "to": "2025-12" },
  "filters": [{ "filter": "country", "values": [160] }],
  "details": ["heading"],
  "metrics": ["metricFOB", "metricKG"]
}
```

## Funcionalidades
- **Pipes**: valores em dólar (`US$ 94,4 bi` e por extenso), peso (`380 mi t` / kg), preço médio US$/kg e percentuais.
- **Gráfico de pizza** com a fatia de cada país (Top 5/8/10 + "Outros"), tooltip e clique.
- **Cards de destaque** de China, EUA e Argentina com posição no ranking e participação.
- **Clique num país** (fatia, legenda ou card) → recarrega os 10 principais produtos vendidos para ele.
- **Filtros**: ano, exportação/importação, quantidade de fatias.
- **Tabela** com ranking completo e busca em tempo real (ignora acentos).
- **Estados de tela**: carregamento (skeleton), erro, vazio e modo offline.

Fonte: https://comexstat.mdic.gov.br · Documentação: https://api-comexstat.mdic.gov.br/docs
