# Project Samarth

Ask a plain-English question about Indian agriculture or rainfall and get a short answer, a chart, and links to the government datasets behind it.

India publishes detailed farm and weather records on [data.gov.in](https://www.data.gov.in), but comparing two states means finding the right tables, cleaning them and joining them by hand. Samarth does that work for four of those datasets.

![Samarth answering a question about maize production and rainfall in Maharashtra](docs/screenshot.png)

*Demo mode, which uses made-up sample figures and labels them as such.*

## Quick start

You need Node.js 22.12 or newer.

```bash
git clone https://github.com/Deveshu04/Project-Samarth.git
cd Project-Samarth
npm install
npm run dev
```

Open http://localhost:5173 and choose **Use demo mode** to try the example questions without any keys.

### Live data

Live mode needs two keys. Enter them on the setup screen, or copy `.env.example` to `.env` and fill them in.

| Variable | Where to get it |
| --- | --- |
| `VITE_GEMINI_API_KEY` | [Google AI Studio](https://aistudio.google.com/apikey) |
| `VITE_DATA_GOV_API_KEY` | [data.gov.in](https://www.data.gov.in/apis) |
| `VITE_GEMINI_MODEL` | Optional, defaults to `gemini-flash-latest` |

> [!WARNING]
> Samarth has no backend, so anything in `.env` is compiled into the JavaScript bundle. Don't deploy a build that contains your own keys. Let visitors enter theirs.

## How it works

```mermaid
flowchart LR
    Q[Question] --> P[Gemini writes a query plan]
    P --> F[Fetch records from data.gov.in]
    F --> A[Aggregate in TypeScript]
    A --> W[Gemini explains the result]
    A --> C[Chart]
    W --> R[Answer with sources]
    C --> R
```

1. **Plan.** Gemini turns the question into JSON: which datasets, states, crops and years, and whether it is a comparison, ranking, trend or correlation.
2. **Fetch.** The app requests the matching records from the data.gov.in API.
3. **Aggregate.** Ordinary code computes averages, rankings and Pearson correlations. The language model never does the arithmetic.
4. **Explain.** Gemini sees only the aggregated table and is told not to state any figure outside it.

If a request fails, the app says so. It never swaps in sample data for a live answer.

## Data

| Dataset | Publisher | Coverage |
| --- | --- | --- |
| [District-wise, season-wise crop production](https://www.data.gov.in/resource/district-wise-season-wise-crop-production-statistics-1997) | Ministry of Agriculture and Farmers Welfare | From 1997 |
| [Sub-divisional monthly rainfall](https://www.data.gov.in/resource/sub-divisional-monthly-rainfall-1901-2017) | India Meteorological Department | 1901 to 2017 |
| [Current daily mandi prices](https://www.data.gov.in/resource/current-daily-price-various-commodities-various-markets-mandi) | Ministry of Agriculture and Farmers Welfare | Updated daily |
| [All-India yield of rice and wheat](https://www.data.gov.in/resource/all-india-level-yield-rice-and-wheat-2014-15-2019-20-ministry-agriculture-and-farmers) | Rajya Sabha | 2014-15 to 2019-20 |

![The data sources panel](docs/data-sources.png)

### Limits

- Rainfall is recorded by meteorological sub-division, not by state. A state's figure is the plain average of its sub-divisions, not weighted by area.
- Each data request stops at 20,000 records. Gemini is told when a table is incomplete so that it can say so.
- Live mode is covered by tests with stubbed API responses and has not yet been verified end to end with real keys.
- "Last 5 years" means the last five years in the dataset, which may not be recent.

## Project structure

```
src/
├── components/           Chat, charts, data sources panel and key setup
│   └── ui/               shadcn/ui primitives
├── services/
│   ├── queryProcessor.ts Runs a question from plan to answer
│   ├── gemini.ts         Query planning and answer writing
│   ├── dataGovClient.ts  Paged data.gov.in requests
│   ├── aggregate.ts      Averages, rankings, trends and correlation
│   ├── datasets.ts       The dataset catalogue
│   └── demo.ts           Sample answers for demo mode
└── types.ts
```

Built with React, TypeScript, Vite, Tailwind CSS, shadcn/ui and Recharts.

## Development

```bash
npm run dev      # start the dev server
npm test         # run the unit tests
npm run lint     # run ESLint
npm run build    # type-check and build to dist/
```

## License

[MIT](LICENSE). The datasets belong to their publishers and are subject to data.gov.in's terms.
