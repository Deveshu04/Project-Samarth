import type { Answer, ChartSpec, DatasetId } from '@/types';
import { getDataset } from './datasets';

interface SampleAnswer {
  prompt: string;
  /** Words a question must contain to get this answer. */
  keywords: string[];
  text: string;
  chart: ChartSpec;
  datasets: DatasetId[];
}

// Illustrative figures only. The UI labels every answer built from them as sample data.
const SAMPLES: SampleAnswer[] = [
  {
    prompt: 'Compare rainfall in Tamil Nadu vs Karnataka (last 5 years)',
    keywords: ['rainfall', 'tamil', 'karnataka'],
    text: `**Karnataka received about 18% more rain than Tamil Nadu** on average across the five years.

- **Karnataka:** 1,102 mm a year
- **Tamil Nadu:** 931 mm a year`,
    chart: {
      type: 'bar',
      title: 'Average annual rainfall',
      data: [
        { name: 'Karnataka', Rainfall: 1102 },
        { name: 'Tamil Nadu', Rainfall: 931 },
      ],
      series: [{ key: 'Rainfall', label: 'Rainfall', unit: 'mm' }],
    },
    datasets: ['rainfall'],
  },
  {
    prompt: 'Show top 3 rice-producing districts in Uttar Pradesh',
    keywords: ['rice', 'districts', 'uttar'],
    text: `**Gorakhpur leads rice production in Uttar Pradesh**, followed by Varanasi and Lucknow.

1. **Gorakhpur:** 2.5 million tonnes
2. **Varanasi:** 1.8 million tonnes
3. **Lucknow:** 1.2 million tonnes`,
    chart: {
      type: 'bar',
      title: 'Rice production',
      data: [
        { name: 'Gorakhpur', Rice: 2.5 },
        { name: 'Varanasi', Rice: 1.8 },
        { name: 'Lucknow', Rice: 1.2 },
      ],
      series: [{ key: 'Rice', label: 'Rice', unit: 'million tonnes' }],
    },
    datasets: ['crop-production'],
  },
  {
    prompt: 'Correlate maize production with rainfall in Maharashtra',
    keywords: ['maize', 'rainfall', 'maharashtra'],
    text: `**Maize output in Maharashtra tends to rise with rainfall** in this five-year sample (Pearson r = 0.85).

- The wettest year, 2021 (1,100 mm), had the largest harvest at 4.0 million tonnes.
- The driest year, 2018 (850 mm), had the smallest at 3.1 million tonnes.
- Five points are too few to separate rainfall from irrigation, seed quality or area sown.`,
    chart: {
      type: 'line',
      title: 'Rainfall and maize production',
      data: [
        { name: '2018', Rainfall: 850, Maize: 3.1 },
        { name: '2019', Rainfall: 1020, Maize: 3.4 },
        { name: '2020', Rainfall: 900, Maize: 3.5 },
        { name: '2021', Rainfall: 1100, Maize: 4.0 },
        { name: '2022', Rainfall: 980, Maize: 3.6 },
      ],
      series: [
        { key: 'Rainfall', label: 'Rainfall', unit: 'mm' },
        { key: 'Maize', label: 'Maize', unit: 'million tonnes' },
      ],
    },
    datasets: ['rainfall', 'crop-production'],
  },
  {
    prompt: 'Compare wheat prices across states',
    keywords: ['wheat', 'prices', 'states'],
    text: `**Punjab has the highest wheat price of the three states**, ₹200 a quintal above Maharashtra.

- **Punjab:** ₹2,550
- **Uttar Pradesh:** ₹2,450
- **Maharashtra:** ₹2,350`,
    chart: {
      type: 'bar',
      title: 'Average modal price of wheat',
      data: [
        { name: 'Punjab', Wheat: 2550 },
        { name: 'Uttar Pradesh', Wheat: 2450 },
        { name: 'Maharashtra', Wheat: 2350 },
      ],
      series: [{ key: 'Wheat', label: 'Wheat', unit: '₹/quintal' }],
    },
    datasets: ['mandi-prices'],
  },
];

export const EXAMPLE_PROMPTS = SAMPLES.map((s) => s.prompt);

export function answerFromSamples(query: string): Answer {
  const words = new Set(query.toLowerCase().match(/[a-z]+/g) ?? []);
  const match = SAMPLES.find((sample) => sample.keywords.every((k) => words.has(k)));

  if (!match) {
    return {
      text: 'Demo mode only has sample answers for the example questions below. Add your API keys to ask anything else.',
      citations: [],
      isSample: true,
    };
  }

  const { text, chart, datasets } = match;
  return {
    text,
    chart,
    citations: datasets.map(getDataset).map((d) => ({ title: d.title, url: d.sourceUrl })),
    isSample: true,
  };
}
