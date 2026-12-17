import type { Dataset, DatasetId } from '@/types';

export const DATASETS: Dataset[] = [
  {
    id: 'crop-production',
    resourceId: '35be999b-0208-4354-b557-f6ca9a5355de',
    title: 'District-wise, season-wise crop production',
    description: 'Cultivated area and production for every district, season and crop.',
    organization: 'Ministry of Agriculture and Farmers Welfare',
    category: 'agriculture',
    coverage: 'From 1997',
    sourceUrl:
      'https://www.data.gov.in/resource/district-wise-season-wise-crop-production-statistics-1997',
  },
  {
    id: 'rainfall',
    resourceId: '8e0bd482-4aba-4d99-9cb9-ff124f6f1c2f',
    title: 'Sub-divisional monthly rainfall',
    description: 'Monthly, seasonal and annual rainfall for each meteorological sub-division.',
    organization: 'India Meteorological Department',
    category: 'climate',
    coverage: '1901 to 2017',
    sourceUrl: 'https://www.data.gov.in/resource/sub-divisional-monthly-rainfall-1901-2017',
  },
  {
    id: 'mandi-prices',
    resourceId: '9ef84268-d588-465a-a308-a864a43d0070',
    title: 'Current daily mandi prices',
    description: 'Minimum, maximum and modal commodity prices reported by markets today.',
    organization: 'Ministry of Agriculture and Farmers Welfare',
    category: 'agriculture',
    coverage: 'Updated daily',
    sourceUrl:
      'https://www.data.gov.in/resource/current-daily-price-various-commodities-various-markets-mandi',
  },
  {
    id: 'national-yield',
    resourceId: '7fbec2fc-85cd-4aec-851d-f473e57a2981',
    title: 'All-India yield of rice and wheat',
    description: 'National average yield of rice and wheat by crop year.',
    organization: 'Rajya Sabha',
    category: 'agriculture',
    coverage: '2014-15 to 2019-20',
    sourceUrl:
      'https://www.data.gov.in/resource/all-india-level-yield-rice-and-wheat-2014-15-2019-20-ministry-agriculture-and-farmers',
  },
];

export const getDataset = (id: DatasetId) => DATASETS.find((d) => d.id === id)!;
