export type DatasetId = 'crop-production' | 'rainfall' | 'mandi-prices' | 'national-yield';

export type QueryType = 'compare' | 'correlate' | 'trend' | 'rank' | 'summarize';

export interface Dataset {
  id: DatasetId;
  resourceId: string;
  title: string;
  description: string;
  organization: string;
  category: 'agriculture' | 'climate';
  coverage: string;
  sourceUrl: string;
}

export interface QueryAnalysis {
  datasets: DatasetId[];
  queryType: QueryType;
  states: string[];
  districts: string[];
  crops: string[];
  years: number[];
  lastNYears?: number;
}

export type ApiRecord = Record<string, string | number | null>;

export type ChartPoint = { name: string } & Record<string, string | number>;

export interface ChartSeries {
  key: string;
  label: string;
  unit: string;
}

export interface ChartSpec {
  type: 'bar' | 'line';
  title: string;
  data: ChartPoint[];
  series: ChartSeries[];
}

export interface Evidence {
  dataset: Dataset;
  chart: ChartSpec;
  recordCount: number;
  truncated: boolean;
}

export interface Answer {
  text: string;
  chart?: ChartSpec;
  citations: { title: string; url: string }[];
  isSample: boolean;
}
