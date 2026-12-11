# 🚢 Monitor de Comércio Exterior

**Dashboard interativo que mostra para onde o Brasil exporta e quais produtos vende, com dados oficiais e ao vivo da API Comex Stat (MDIC).**

🔗 **[Ver o projeto no ar](https://megale-tech.github.io/Monitor-de-Com-rcio-Exterior/)**

![Painel do Monitor de Comércio Exterior com as exportações brasileiras de 2025](docs/preview.jpg)

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=flat&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=flat&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=flat&logo=javascript&logoColor=black)
![API REST](https://img.shields.io/badge/API-Comex%20Stat-0b6e4f?style=flat)
![Sem dependências](https://img.shields.io/badge/depend%C3%AAncias-zero-12263a?style=flat)

---

## 💡 O problema

Os dados de comércio exterior do Brasil são públicos, mas ficam espalhados em consultas e tabelas enormes no site do governo. Para quem não é da área, responder perguntas simples como *"quem é o maior comprador do Brasil?"* ou *"o que mais vendemos para a China?"* dá trabalho.

## ✅ A solução

Um painel que consulta a API oficial em tempo real e transforma milhões de registros em:

- **Indicadores**: valor total exportado (US$ FOB), peso em toneladas, preço médio por kg e número de países parceiros
- **Gráfico de pizza interativo** com a fatia de cada país. **Clicou num país, aparecem os 10 produtos mais vendidos para ele**
- **Destaques** de China, Estados Unidos e Argentina, com posição no ranking e participação
- **Ranking completo** de países com busca em tempo real (ignora acentos)
- **Filtros** por ano e por fluxo (exportação ou importação)

---

## 🛠️ Destaques técnicos

O projeto foi feito com **HTML, CSS e JavaScript puro, sem nenhuma biblioteca ou framework**, para mostrar o domínio da base.

| Desafio | Como resolvi |
|---|---|
| Gráfico sem biblioteca | Gráfico de rosca desenhado à mão em **SVG**: cada fatia é calculada com trigonometria (`Math.sin` / `Math.cos`) e montada como um `path` de arcos |
| Formatar dólar, kg e % | Funções no estilo **"pipes"** com `Intl.NumberFormat` (`94412000000` vira `US$ 94,4 bi`) |
| A API limita requisições | Nova tentativa automática ao receber HTTP 429, **cache** de consultas e tempo limite com `AbortController` |
| Respostas fora de ordem | Controle com um identificador de carregamento, para que uma resposta antiga nunca sobrescreva uma nova (evita condição de corrida) |
| API indisponível | **Modo offline** com dados ilustrativos e aviso claro na tela, sem página em branco |
| Segurança | Todo texto vindo da API é escapado antes de ir para o HTML (proteção contra **XSS**) |
| Acessibilidade | HTML semântico, `aria-label`, navegação por teclado nas fatias do gráfico |
| Responsividade | CSS Grid + Flexbox e layout adaptado para celular |

---

## 📁 Estrutura

```
├── index.html            estrutura semântica da página
├── css/
│   └── style.css         visual: variáveis CSS, Grid, Flexbox, animações, responsivo
├── docs/
│   └── preview.jpg       captura do painel usada neste README
└── js/
    ├── pipes.js          formatação de valores (US$, kg, %, datas)
    ├── api.js            comunicação com a API: fetch, cache, nova tentativa, timeout
    ├── graficos.js       gráfico de pizza em SVG e barras, sem biblioteca
    ├── dados-offline.js  plano B caso a API fique fora do ar
    └── app.js            estado da tela, eventos e renderização
```

Cada arquivo tem uma única responsabilidade: se a API mudar, só o `api.js` muda; se o visual mudar, só o CSS.

## 🔌 API utilizada

[API Comex Stat — MDIC/Secex](https://api-comexstat.mdic.gov.br/docs)

| Método | Rota | Uso |
|---|---|---|
| `GET` | `/general/dates/updated` | Data da última atualização dos dados |
| `GET` | `/tables/countries` | Códigos dos países |
| `POST` | `/general` | Consulta agregada por país (`country`) ou por produto (`heading`, SH4) |

---

## ▶️ Como rodar localmente

1. Clone o repositório
2. Abra a pasta no VS Code
3. Clique com o botão direito em `index.html` e escolha **Open with Live Server**

Precisa de internet para os dados ao vivo.

---

## 👤 Autor

**Johann Maneschy Megale**

---

© 2026 Johann Maneschy Megale. Todos os direitos reservados.
Este código está disponível publicamente **apenas para visualização**. Não é permitido copiar, modificar ou redistribuir sem autorização do autor.
