import type { MarketData, MarketId } from './types';

/**
 * Loads a pre-built static market snapshot (`data/us.json` or `data/crypto.json`),
 * generated during static builds (such as GitHub Pages via `npm run data:static`).
 */
export async function loadStaticMarket(market: MarketId): Promise<MarketData> {
  const url = `${import.meta.env.BASE_URL}data/${market}.json`;
  const res = await fetch(url, { cache: 'no-cache' });
  if (!res.ok) throw new Error(`no static ${market} snapshot (${res.status})`);
  const type = res.headers.get('content-type') ?? '';
  if (type && !type.includes('json')) throw new Error(`static ${market} snapshot is not JSON`);
  const data = (await res.json()) as MarketData;
  if (data.market !== market || !Array.isArray(data.assets) || data.assets.length < 5) {
    throw new Error(`the static ${market} snapshot is empty`);
  }
  return data;
}

export const loadUs = (): Promise<MarketData> => loadStaticMarket('us');
