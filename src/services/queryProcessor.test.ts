import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { pearson } from './aggregate';
import { EXAMPLE_PROMPTS } from './demo';
import { processQuery } from './queryProcessor';

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const gemini = (text: string) => json({ candidates: [{ content: { parts: [{ text }] } }] });

let store: Record<string, string>;

beforeEach(() => {
  store = {};
  vi.stubGlobal('localStorage', { getItem: (key: string) => store[key] ?? null });
  vi.stubEnv('VITE_GEMINI_API_KEY', '');
  vi.stubEnv('VITE_DATA_GOV_API_KEY', '');
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe('demo mode', () => {
  it.each(EXAMPLE_PROMPTS)('answers "%s" with labelled sample data', async (prompt) => {
    const answer = await processQuery(prompt);
    expect(answer.isSample).toBe(true);
    expect(answer.chart?.data.length).toBeGreaterThan(0);
  });

  it('quotes the correlation its own sample data gives', async () => {
    const { chart, text } = await processQuery('Correlate maize production with rainfall in Maharashtra');
    const column = (key: string) => chart!.data.map((p) => Number(p[key]));
    expect(text).toContain(`r = ${pearson(column('Rainfall'), column('Maize'))!.toFixed(2)}`);
  });

  it.each(['Who won the cricket match?', 'Show rice districts in Bihar'])(
    'declines "%s", which it has no sample for',
    async (question) => {
      expect((await processQuery(question)).chart).toBeUndefined();
    }
  );
});

describe('live mode', () => {
  beforeEach(() => {
    store = { gemini_api_key: 'test-gemini', data_gov_api_key: 'test-data-gov' };
  });

  it('plans, fetches per state, aggregates and cites', async () => {
    const dataUrls: URL[] = [];
    const prompts: string[] = [];
    vi.stubGlobal('fetch', async (input: string | URL, init?: RequestInit) => {
      const url = new URL(input);
      if (url.hostname === 'generativelanguage.googleapis.com') {
        prompts.push(String(init?.body));
        if (prompts.length > 1) return gemini('Punjab grows more.');
        return gemini(
          JSON.stringify({
            datasets: ['crop-production', 'made-up'],
            queryType: 'compare',
            states: ['Punjab', 'Bihar'],
            crops: ['Rice'],
          })
        );
      }
      dataUrls.push(url);
      const state = url.searchParams.get('filters[state_name]');
      const tonnes = state === 'Punjab' ? 20 : 10;
      return json({
        total: 1,
        records: [{ state_name: state, crop_year: 2014, crop: 'Rice', production_: tonnes }],
      });
    });

    const answer = await processQuery('Compare rice in Punjab and Bihar');

    expect(dataUrls).toHaveLength(2);
    expect(dataUrls[0].searchParams.get('filters[crop]')).toBe('Rice');
    expect(prompts[1]).toContain('Punjab');
    expect(answer).toMatchObject({ text: 'Punjab grows more.', isSample: false });
    expect(answer.chart?.data.map((p) => p.name)).toEqual(['Punjab', 'Bihar']);
    expect(answer.citations).toHaveLength(1);
  });

  it('drops rows for other states when the API ignores a filter', async () => {
    let calls = 0;
    const plan = { datasets: ['mandi-prices'], queryType: 'compare', states: ['Punjab'], crops: [] };
    vi.stubGlobal('fetch', async (input: string | URL) => {
      if (new URL(input).hostname === 'api.data.gov.in') {
        return json({
          total: 2,
          records: [
            { state: 'Punjab', commodity: 'Wheat', modal_price: 2500 },
            { state: 'Kerala', commodity: 'Pepper', modal_price: 60000 },
          ],
        });
      }
      return gemini(calls++ ? 'Wheat.' : JSON.stringify(plan));
    });

    const answer = await processQuery('Prices in Punjab');
    expect(answer.chart?.data).toEqual([{ name: 'Wheat', 'Modal price': 2500 }]);
  });

  it('reports a rejected key instead of falling back to sample data', async () => {
    vi.stubGlobal('fetch', async (input: string | URL) =>
      new URL(input).hostname === 'api.data.gov.in'
        ? json({ error: 'Key not authorised' }, 403)
        : gemini('{"datasets":["rainfall"],"queryType":"trend"}')
    );
    await expect(processQuery('Rainfall trend')).rejects.toThrow('rejected the API key');
  });
});
