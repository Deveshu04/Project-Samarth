import { describe, expect, it } from 'vitest';
import type { QueryAnalysis } from '@/types';
import {
  aggregatePrices,
  aggregateProduction,
  aggregateRainfall,
  aggregateYield,
  joinByYear,
  pearson,
  selectYears,
  stateOfSubdivision,
} from './aggregate';

const plan = (overrides: Partial<QueryAnalysis> = {}): QueryAnalysis => ({
  datasets: [],
  queryType: 'summarize',
  states: [],
  districts: [],
  crops: [],
  years: [],
  ...overrides,
});

const crop = (state: string, district: string, year: number, name: string, tonnes: number | string) => ({
  state_name: state,
  district_name: district,
  crop_year: year,
  crop: name,
  production_: tonnes,
});

describe('aggregateProduction', () => {
  it('averages over years instead of summing them', () => {
    const { data } = aggregateProduction(
      [
        crop('Punjab', 'A', 2010, 'Rice', 100),
        crop('Punjab', 'B', 2010, 'Rice', 50),
        crop('Punjab', 'A', 2011, 'Rice', 250),
        crop('Bihar', 'C', 2010, 'Rice', 300),
      ],
      plan({ queryType: 'compare', states: ['Punjab', 'Bihar'], crops: ['Rice'] })
    );
    expect(data).toEqual([
      { name: 'Bihar', 'Rice production': 300 },
      { name: 'Punjab', 'Rice production': 200 },
    ]);
  });

  it('ranks districts within a state and skips missing values', () => {
    const { data } = aggregateProduction(
      [
        crop('Punjab', 'A', 2010, 'Rice', 10),
        crop('Punjab', 'B', 2010, 'Rice', 30),
        crop('Punjab', 'C', 2010, 'Rice', 'NA'),
      ],
      plan({ queryType: 'rank', states: ['Punjab'], crops: ['Rice'] })
    );
    expect(data.map((p) => p.name)).toEqual(['B', 'A']);
  });

  it('keeps only the districts asked about', () => {
    const { data } = aggregateProduction(
      [crop('Punjab', 'LUDHIANA', 2010, 'Rice', 10), crop('Punjab', 'MOGA', 2010, 'Rice', 30)],
      plan({ queryType: 'compare', districts: ['Ludhiana'], crops: ['Rice'] })
    );
    expect(data.map((p) => p.name)).toEqual(['LUDHIANA']);
  });

  it('gives each state its own line in a trend', () => {
    const chart = aggregateProduction(
      [crop('Punjab', 'A', 2011, 'Rice', 2), crop('Bihar', 'B', 2010, 'Rice', 1)],
      plan({ queryType: 'trend', states: ['Punjab', 'Bihar'], crops: ['Rice'] })
    );
    expect(chart.type).toBe('line');
    expect(chart.series.map((s) => s.key)).toEqual(['Punjab', 'Bihar']);
    expect(chart.data.map((p) => p.name)).toEqual(['2010', '2011']);
  });

  it('keeps crops apart when several are compared across states', () => {
    const { data } = aggregateProduction(
      [crop('Punjab', 'A', 2010, 'Rice', 5), crop('Punjab', 'A', 2010, 'Wheat', 7)],
      plan({ queryType: 'compare', states: ['Punjab', 'Bihar'], crops: ['Rice', 'Wheat'] })
    );
    expect(data).toEqual([{ name: 'Punjab', Rice: 5, Wheat: 7 }]);
  });

  it('leaves coconut out of crop rankings because it is counted in nuts', () => {
    const { data } = aggregateProduction(
      [crop('Kerala', 'A', 2010, 'Coconut', 9e9), crop('Kerala', 'A', 2010, 'Rice', 5)],
      plan({ states: ['Kerala'] })
    );
    expect(data.map((p) => p.name)).toEqual(['Rice']);
  });
});

it('averages the rainfall sub-divisions that make up a state', () => {
  const { data } = aggregateRainfall(
    [
      { subdivision: 'VIDARBHA', year: 2017, annual: 1000 },
      { subdivision: 'KONKAN & GOA', year: 2017, annual: 3000 },
      { subdivision: 'TAMIL NADU', year: 2017, annual: 900 },
      { subdivision: 'PUNJAB', year: 2017, annual: 600 },
    ],
    plan({ queryType: 'compare', states: ['Maharashtra', 'Tamil Nadu'] })
  );
  expect(data).toEqual([
    { name: 'Maharashtra', Rainfall: 2000 },
    { name: 'Tamil Nadu', Rainfall: 900 },
  ]);
});

it('matches sub-divisions with and without an alias', () => {
  expect(stateOfSubdivision('COASTAL KARNATAKA', ['Karnataka'])).toBe('Karnataka');
  expect(stateOfSubdivision('ORISSA', ['Odisha'])).toBe('Odisha');
  expect(stateOfSubdivision('PUNJAB', ['Odisha'])).toBeUndefined();
});

it('counts "last N years" back from the newest record', () => {
  const records = [2013, 2014, 2015].map((year) => ({ year }));
  expect(selectYears(records, 'year', plan({ lastNYears: 2 }))).toEqual([
    { year: 2014 },
    { year: 2015 },
  ]);
});

it('averages modal prices by state', () => {
  const { data } = aggregatePrices(
    [
      { state: 'Punjab', commodity: 'Wheat', modal_price: 2000 },
      { state: 'Punjab', commodity: 'Wheat', modal_price: 3000 },
    ],
    plan({ crops: ['Wheat'] })
  );
  expect(data).toEqual([{ name: 'Punjab', 'Modal price': 2500 }]);
});

it('plots only the crop asked about in national yields', () => {
  const chart = aggregateYield([{ _year: '2014-15', rice: 2, wheat: 3 }], plan({ crops: ['Rice'] }));
  expect(chart.data).toEqual([{ name: '2014-15', Rice: 2 }]);
});

it('computes Pearson r, and nothing when it is undefined', () => {
  expect(pearson([1, 2, 3], [2, 4, 6])).toBeCloseTo(1);
  expect(pearson([1, 2, 3], [3, 2, 1])).toBeCloseTo(-1);
  expect(pearson([1, 2], [1, 2])).toBeUndefined();
  expect(pearson([1, 1, 1], [1, 2, 3])).toBeUndefined();
});

it('joins charts on shared years only', () => {
  const line = (key: string, unit: string, years: string[]) => ({
    type: 'line' as const,
    title: key,
    data: years.map((name, i) => ({ name, [key]: i })),
    series: [{ key, label: key, unit }],
  });
  const joined = joinByYear(line('Rain', 'mm', ['2010', '2011']), line('Rice', 't', ['2011', '2012']));
  expect(joined?.data).toEqual([{ name: '2011', Rain: 1, Rice: 0 }]);
});
