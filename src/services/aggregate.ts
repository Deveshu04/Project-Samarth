import type { ApiRecord, ChartPoint, ChartSpec, QueryAnalysis } from '@/types';

const MAX_GROUPS = 10;

// Coconut is counted in nuts, and totals repeat other rows, so neither belongs in a crop ranking.
const NOT_COMPARABLE = /^(coconut|total)/i;

// IMD sub-divisions whose names do not contain the state they belong to.
const SUBDIVISION_ALIASES: Record<string, string[]> = {
  'andhra pradesh': ['andhra', 'rayalaseema'],
  chhattisgarh: ['chattisgarh'],
  goa: ['konkan'],
  gujarat: ['saurashtra'],
  maharashtra: ['konkan', 'marathwada', 'matathwada', 'vidarbha'],
  manipur: ['naga mani'],
  meghalaya: ['assam'],
  mizoram: ['naga mani'],
  nagaland: ['naga mani'],
  odisha: ['orissa'],
  tripura: ['naga mani'],
  sikkim: ['sub himalayan'],
};

type Row = { x: string; series: string; year: string; value: number };

const toNumber = (value: ApiRecord[string]) =>
  value === null || value === undefined || value === '' ? NaN : Number(value);

const mean = (values: number[]) => values.reduce((sum, v) => sum + v, 0) / values.length;
const round = (value: number) => Number(value.toFixed(2));

export function stateOfSubdivision(subdivision: string, states: string[]): string | undefined {
  const name = subdivision.toLowerCase();
  return states.find((state) => {
    const key = state.toLowerCase();
    return name.includes(key) || SUBDIVISION_ALIASES[key]?.some((alias) => name.includes(alias));
  });
}

export function selectYears(
  records: ApiRecord[],
  field: string,
  { years, lastNYears }: QueryAnalysis
): ApiRecord[] {
  if (years.length > 0) return records.filter((r) => years.includes(Number(r[field])));
  if (!lastNYears) return records;
  const latest = records.reduce((max, r) => Math.max(max, Number(r[field]) || 0), 0);
  return records.filter((r) => Number(r[field]) > latest - lastNYears);
}

function pivot(rows: Row[], combine: (group: Row[]) => number): ChartPoint[] {
  const groups = new Map<string, Map<string, Row[]>>();
  for (const row of rows) {
    const bySeries = groups.get(row.x) ?? new Map<string, Row[]>();
    bySeries.set(row.series, [...(bySeries.get(row.series) ?? []), row]);
    groups.set(row.x, bySeries);
  }
  return [...groups].map(([name, bySeries]) => {
    const point: ChartPoint = { name };
    for (const [series, group] of bySeries) point[series] = round(combine(group));
    return point;
  });
}

function buildChart(
  rows: Row[],
  combine: (group: Row[]) => number,
  options: { title: string; unit: string; byYear: boolean }
): ChartSpec {
  const keys = [...new Set(rows.map((r) => r.series))];
  let data = pivot(rows, combine);

  if (options.byYear) {
    data.sort((a, b) => a.name.localeCompare(b.name));
  } else {
    const total = (p: ChartPoint) => keys.reduce((sum, key) => sum + (Number(p[key]) || 0), 0);
    data = data.sort((a, b) => total(b) - total(a)).slice(0, MAX_GROUPS);
  }

  return {
    type: options.byYear ? 'line' : 'bar',
    title: options.title,
    data,
    series: keys.map((key) => ({ key, label: key, unit: options.unit })),
  };
}

const isOverTime = ({ queryType }: QueryAnalysis) =>
  queryType === 'trend' || queryType === 'correlate';

const perYear = (group: Row[]) =>
  group.reduce((sum, r) => sum + r.value, 0) / new Set(group.map((r) => r.year)).size;

export function aggregateProduction(records: ApiRecord[], analysis: QueryAnalysis): ChartSpec {
  const byYear = isOverTime(analysis);
  const text = (r: ApiRecord, field: string) => String(r[field] ?? '').trim();

  const districts = analysis.districts.map((d) => d.toLowerCase());
  let xField = 'state_name';
  if (byYear) xField = 'crop_year';
  else if (districts.length > 0) xField = 'district_name';
  else if (analysis.queryType === 'rank' && analysis.states.length > 0) xField = 'district_name';
  else if (analysis.crops.length !== 1 && analysis.states.length === 1) xField = 'crop';

  let seriesField: string | undefined;
  if (byYear && analysis.states.length > 1) seriesField = 'state_name';
  else if (xField !== 'crop' && analysis.crops.length > 1) seriesField = 'crop';
  const seriesName = analysis.crops.length === 1 ? `${analysis.crops[0]} production` : 'Production';

  const rows = selectYears(records, 'crop_year', analysis)
    .filter((r) => !districts.length || districts.includes(text(r, 'district_name').toLowerCase()))
    .filter((r) => analysis.crops.length > 0 || !NOT_COMPARABLE.test(text(r, 'crop')))
    .map((r) => ({
      x: text(r, xField),
      series: seriesField ? text(r, seriesField) : seriesName,
      year: text(r, 'crop_year'),
      value: toNumber(r.production_),
    }))
    .filter((r) => r.x && Number.isFinite(r.value));

  return buildChart(rows, perYear, {
    title: byYear ? `${seriesName} by year` : `Average annual ${seriesName.toLowerCase()}`,
    unit: 'tonnes',
    byYear,
  });
}

export function aggregateRainfall(records: ApiRecord[], analysis: QueryAnalysis): ChartSpec {
  const byYear = isOverTime(analysis);
  const { states } = analysis;

  const rows = selectYears(records, 'year', analysis)
    .map((r) => {
      const subdivision = String(r.subdivision ?? '');
      const place = states.length ? stateOfSubdivision(subdivision, states) : subdivision;
      return {
        x: byYear ? String(r.year) : (place ?? ''),
        series: byYear && states.length > 1 ? (place ?? '') : 'Rainfall',
        year: String(r.year),
        value: place ? toNumber(r.annual) : NaN,
      };
    })
    .filter((r) => Number.isFinite(r.value));

  return buildChart(rows, (group) => mean(group.map((r) => r.value)), {
    title: byYear ? 'Annual rainfall by year' : 'Average annual rainfall',
    unit: 'mm',
    byYear,
  });
}

export function aggregatePrices(records: ApiRecord[], analysis: QueryAnalysis): ChartSpec {
  let xField = 'commodity';
  if (analysis.crops.length === 1) xField = analysis.states.length === 1 ? 'market' : 'state';

  const rows = records
    .map((r) => ({
      x: String(r[xField] ?? ''),
      series: 'Modal price',
      year: '',
      value: toNumber(r.modal_price),
    }))
    .filter((r) => r.x && Number.isFinite(r.value));

  return buildChart(rows, (group) => mean(group.map((r) => r.value)), {
    title: 'Average modal price today',
    unit: '₹/quintal',
    byYear: false,
  });
}

export function aggregateYield(records: ApiRecord[], analysis: QueryAnalysis): ChartSpec {
  const asked = analysis.crops.map((crop) => crop.toLowerCase());
  const matching = ['rice', 'wheat'].filter((crop) => asked.includes(crop));
  const crops = matching.length ? matching : ['rice', 'wheat'];

  const rows = records.flatMap((r) =>
    crops
      .map((crop) => ({
        x: String(r._year ?? ''),
        series: crop === 'rice' ? 'Rice' : 'Wheat',
        year: String(r._year ?? ''),
        value: toNumber(r[crop]),
      }))
      .filter((row) => row.x && Number.isFinite(row.value))
  );

  return buildChart(rows, (group) => mean(group.map((r) => r.value)), {
    title: 'National yield by crop year',
    unit: 'kg/ha',
    byYear: true,
  });
}

export function pearson(xs: number[], ys: number[]): number | undefined {
  if (xs.length < 3 || xs.length !== ys.length) return undefined;
  const mx = mean(xs);
  const my = mean(ys);
  let xy = 0;
  let xx = 0;
  let yy = 0;
  xs.forEach((x, i) => {
    xy += (x - mx) * (ys[i] - my);
    xx += (x - mx) ** 2;
    yy += (ys[i] - my) ** 2;
  });
  return xx && yy ? xy / Math.sqrt(xx * yy) : undefined;
}

/** Joins two single-series yearly charts on the years they share. */
export function joinByYear(a: ChartSpec, b: ChartSpec): ChartSpec | undefined {
  if (a.series.length !== 1 || b.series.length !== 1) return undefined;
  const [keyA, keyB] = [a.series[0].key, b.series[0].key];
  const lookup = new Map(b.data.map((p) => [p.name, p[keyB]]));
  const data = a.data
    .filter((p) => lookup.has(p.name))
    .map((p): ChartPoint => ({ name: p.name, [keyA]: p[keyA], [keyB]: lookup.get(p.name)! }));
  if (data.length === 0) return undefined;
  return { type: 'line', title: `${keyA} and ${keyB}`, data, series: [...a.series, ...b.series] };
}
