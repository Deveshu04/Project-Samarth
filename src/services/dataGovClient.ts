import type { ApiRecord } from '@/types';
import { getDataGovKey } from './apiKeys';

const BASE_URL = 'https://api.data.gov.in/resource';
const PAGE_SIZE = 5000;
const MAX_RECORDS = 20000;

export interface FetchResult {
  records: ApiRecord[];
  truncated: boolean;
}

async function fetchPage(url: URL): Promise<{ records: ApiRecord[]; total: number }> {
  // Rejected keys come back without CORS headers, so browsers report them as a network failure.
  const response = await fetch(url, { signal: AbortSignal.timeout(30000) }).catch(() => {
    throw new Error('Could not read from data.gov.in. Check your API key and connection.');
  });
  if (response.status === 400 || response.status === 403) {
    throw new Error('data.gov.in rejected the API key.');
  }
  if (!response.ok) throw new Error(`data.gov.in returned HTTP ${response.status}.`);

  const body = await response.json();
  return { records: body.records ?? [], total: Number(body.total ?? 0) };
}

export async function fetchRecords(
  resourceId: string,
  filters: Record<string, string> = {}
): Promise<FetchResult> {
  const records: ApiRecord[] = [];
  let total = 0;

  do {
    const url = new URL(`${BASE_URL}/${resourceId}`);
    url.searchParams.set('api-key', getDataGovKey());
    url.searchParams.set('format', 'json');
    url.searchParams.set('limit', String(PAGE_SIZE));
    url.searchParams.set('offset', String(records.length));
    for (const [field, value] of Object.entries(filters)) {
      url.searchParams.set(`filters[${field}]`, value);
    }

    const page = await fetchPage(url);
    if (page.records.length === 0) break;
    records.push(...page.records);
    total = page.total;
  } while (records.length < total && records.length < MAX_RECORDS);

  return { records, truncated: records.length < total };
}
