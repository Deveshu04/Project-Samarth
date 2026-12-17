import type { DatasetId, Evidence, QueryAnalysis, QueryType } from '@/types';
import { getGeminiKey } from './apiKeys';
import { DATASETS } from './datasets';

const MODEL = import.meta.env.VITE_GEMINI_MODEL || 'gemini-flash-latest';
const QUERY_TYPES: QueryType[] = ['compare', 'correlate', 'trend', 'rank', 'summarize'];

async function generate(prompt: string, json = false): Promise<string> {
  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': getGeminiKey() },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        ...(json && { generationConfig: { responseMimeType: 'application/json' } }),
      }),
    }
  );

  const body = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(`Gemini: ${body?.error?.message ?? `HTTP ${response.status}`}`);
  }

  const parts: { text?: string }[] = body?.candidates?.[0]?.content?.parts ?? [];
  const text = parts.map((part) => part.text ?? '').join('');
  if (!text) throw new Error('Gemini returned an empty response.');
  return text;
}

const strings = (value: unknown) =>
  Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string' && v !== '') : [];

export function parseAnalysis(text: string): QueryAnalysis {
  const raw = JSON.parse(text.replace(/^\s*```(?:json)?|```\s*$/g, ''));
  const known = new Set<string>(DATASETS.map((d) => d.id));
  const lastNYears = Number(raw.lastNYears);

  return {
    datasets: strings(raw.datasets).filter((id): id is DatasetId => known.has(id)),
    queryType: QUERY_TYPES.includes(raw.queryType) ? raw.queryType : 'summarize',
    states: strings(raw.states),
    districts: strings(raw.districts),
    crops: strings(raw.crops),
    years: Array.isArray(raw.years) ? raw.years.map(Number).filter(Number.isInteger) : [],
    lastNYears: lastNYears > 0 ? lastNYears : undefined,
  };
}

export async function analyzeQuery(query: string): Promise<QueryAnalysis> {
  const catalog = DATASETS.map((d) => `- ${d.id}: ${d.title} (${d.coverage}). ${d.description}`);
  const text = await generate(
    `Turn a question about Indian agriculture or climate into a JSON query plan.

Datasets:
${catalog.join('\n')}

Return JSON with these keys:
- datasets: ids of the datasets needed, most important first; [] if none can answer it
- queryType: one of ${QUERY_TYPES.join(', ')}
- states, districts, crops: names in English title case, e.g. "Uttar Pradesh", "Rice"; [] if not mentioned
- years: every specific year mentioned or inside a stated range, as integers
- lastNYears: integer for phrases like "last 5 years", otherwise null

Question: ${JSON.stringify(query)}`,
    true
  );
  return parseAnalysis(text);
}

export function writeAnswer(
  query: string,
  evidence: Evidence[],
  correlation?: number
): Promise<string> {
  const tables = evidence.map(({ dataset, chart, recordCount, truncated }) => ({
    source: dataset.title,
    coverage: dataset.coverage,
    measure: chart.title,
    series: chart.series,
    rows: chart.data,
    recordsAggregated: recordCount,
    incomplete: truncated,
  }));

  return generate(`Answer the question using only the tables below, which were computed from data.gov.in records.

Question: ${JSON.stringify(query)}
Tables: ${JSON.stringify(tables)}
${correlation === undefined ? '' : `Pearson correlation between rainfall and production: ${correlation.toFixed(2)}`}

Rules:
- Start with the direct answer, then at most five short bullet points. Use Markdown, no headings.
- Never state a figure that is not in the tables. Include units.
- Say so if the data does not cover the period or place asked about, or if a table is marked incomplete.`);
}
