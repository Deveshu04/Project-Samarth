import type { Answer, ApiRecord, ChartSpec, DatasetId, Evidence, QueryAnalysis } from '@/types';
import {
  aggregatePrices,
  aggregateProduction,
  aggregateRainfall,
  aggregateYield,
  joinByYear,
  pearson,
} from './aggregate';
import { isLiveMode } from './apiKeys';
import { fetchRecords, type FetchResult } from './dataGovClient';
import { getDataset } from './datasets';
import { answerFromSamples } from './demo';
import { analyzeQuery, writeAnswer } from './gemini';

const AGGREGATORS: Record<DatasetId, (r: ApiRecord[], a: QueryAnalysis) => ChartSpec> = {
  'crop-production': aggregateProduction,
  rainfall: aggregateRainfall,
  'mandi-prices': aggregatePrices,
  'national-yield': aggregateYield,
};

/** The API accepts one value per field, so every state and crop pair is its own request. */
export function buildFilters(id: DatasetId, analysis: QueryAnalysis): Record<string, string>[] {
  const fields = {
    'crop-production': { state: 'state_name', crop: 'crop' },
    'mandi-prices': { state: 'state.keyword', crop: 'commodity' },
    rainfall: null,
    'national-yield': null,
  }[id];
  if (!fields) return [{}];

  const states = analysis.states.length ? analysis.states : [undefined];
  const crops = analysis.crops.length ? analysis.crops : [undefined];
  const year = analysis.years.length === 1 ? String(analysis.years[0]) : undefined;

  return states.flatMap((state) =>
    crops.map((crop) => ({
      ...(state && { [fields.state]: state }),
      ...(crop && { [fields.crop]: crop }),
      ...(year && id === 'crop-production' && { crop_year: year }),
    }))
  );
}

/** The API ignores filters it does not recognise, so the rows are checked again here. */
function matchesPlan(id: DatasetId, record: ApiRecord, { states, crops }: QueryAnalysis): boolean {
  const allows = (wanted: string[], value: ApiRecord[string]) =>
    wanted.length === 0 ||
    wanted.some((name) => name.toLowerCase() === String(value).trim().toLowerCase());

  if (id === 'crop-production') {
    return allows(states, record.state_name) && allows(crops, record.crop);
  }
  if (id === 'mandi-prices') {
    return allows(states, record.state) && allows(crops, record.commodity);
  }
  return true;
}

async function gatherEvidence(id: DatasetId, analysis: QueryAnalysis): Promise<Evidence> {
  const dataset = getDataset(id);
  const results: FetchResult[] = await Promise.all(
    buildFilters(id, analysis).map((filters) => fetchRecords(dataset.resourceId, filters))
  );
  const records = results.flatMap((r) => r.records).filter((r) => matchesPlan(id, r, analysis));
  return {
    dataset,
    chart: AGGREGATORS[id](records, analysis),
    recordCount: records.length,
    truncated: results.some((r) => r.truncated),
  };
}

function correlate(evidence: Evidence[]): { chart: ChartSpec; r?: number } | undefined {
  const rainfall = evidence.find((e) => e.dataset.id === 'rainfall');
  const production = evidence.find((e) => e.dataset.id === 'crop-production');
  if (!rainfall || !production) return undefined;

  const chart = joinByYear(rainfall.chart, production.chart);
  if (!chart) return undefined;
  const [x, y] = chart.series.map(({ key }) => chart.data.map((p) => Number(p[key])));
  return { chart, r: pearson(x, y) };
}

export async function processQuery(query: string): Promise<Answer> {
  if (!isLiveMode()) return answerFromSamples(query);

  const analysis = await analyzeQuery(query);
  if (analysis.datasets.length === 0) {
    return {
      text: 'None of the connected datasets can answer that. Try asking about crop production, rainfall, mandi prices, or national rice and wheat yields.',
      citations: [],
      isSample: false,
    };
  }

  const gathered = await Promise.all(analysis.datasets.map((id) => gatherEvidence(id, analysis)));
  const evidence = gathered.filter((e) => e.chart.data.length > 0);
  if (evidence.length === 0) {
    return {
      text: 'data.gov.in returned no matching records. Check the spelling of the state or crop, or try a different year.',
      citations: gathered.map(({ dataset }) => ({ title: dataset.title, url: dataset.sourceUrl })),
      isSample: false,
    };
  }

  const correlation = analysis.queryType === 'correlate' ? correlate(evidence) : undefined;
  return {
    text: await writeAnswer(query, evidence, correlation?.r),
    chart: correlation?.chart ?? evidence[0].chart,
    citations: evidence.map(({ dataset }) => ({ title: dataset.title, url: dataset.sourceUrl })),
    isSample: false,
  };
}
