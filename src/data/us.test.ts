import { afterEach, describe, expect, it, vi } from 'vitest';
import { demoCrypto, demoUs } from './demo';
import { loadStaticMarket, loadUs } from './us';

afterEach(() => vi.unstubAllGlobals());

describe('static market snapshots', () => {
  it('loads a valid US market snapshot', async () => {
    const sample = demoUs(Date.parse('2026-12-02T16:00:00Z'));
    vi.stubGlobal('fetch', vi.fn(async () => Response.json(sample)));
    const data = await loadUs();
    expect(data.market).toBe('us');
    expect(data.assets.length).toBeGreaterThan(50);
  });

  it('loads a valid crypto snapshot', async () => {
    const sample = demoCrypto(Date.parse('2026-12-02T16:00:00Z'), 20);
    vi.stubGlobal('fetch', vi.fn(async () => Response.json(sample)));
    const data = await loadStaticMarket('crypto');
    expect(data.market).toBe('crypto');
    expect(data.assets.length).toBe(20);
  });

  it('rejects HTML 404 fallback pages cleanly', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('<!doctype html><html></html>', {
      status: 200,
      headers: { 'content-type': 'text/html' },
    })));
    await expect(loadUs()).rejects.toThrow(/not JSON/);
  });

  it('rejects missing or empty snapshots', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('Not Found', { status: 404 })));
    await expect(loadStaticMarket('us')).rejects.toThrow(/404/);

    vi.stubGlobal('fetch', vi.fn(async () => Response.json({ market: 'us', assets: [] })));
    await expect(loadStaticMarket('us')).rejects.toThrow(/empty/);
  });
});
