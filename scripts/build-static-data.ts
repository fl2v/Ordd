import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { loadConfig, ROOT } from '../server/config';
import { UsEngine } from '../server/us/engine';
import { loadCrypto } from '../src/data/crypto';

/**
 * Fetches live US (S&P 500 + Cboe options) and crypto market snapshots and writes
 * them to `public/data/us.json` and `public/data/crypto.json` for static hosting
 * (such as GitHub Pages).
 *
 * Usage:
 *   npm run data:static
 *   tsx scripts/build-static-data.ts --no-options --out public/data
 */
const args = process.argv.slice(2);
const flag = (name: string) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};
const outDir = resolve(ROOT, flag('--out') ?? 'public/data');
const skipOptions = args.includes('--no-options');
const strict = args.includes('--strict');
const limitArg = Number(flag('--limit'));
const limit = Number.isFinite(limitArg) && limitArg > 0 ? limitArg : undefined;

const log = (msg: string) => console.log(`[static-data] ${msg}`);

async function buildUs(): Promise<boolean> {
  const cfg = loadConfig();
  const engine = new UsEngine({
    refreshMinutes: cfg.us.refreshMinutes,
    popular: cfg.us.popular,
    cacheFile: null,
    concurrency: Math.max(cfg.us.concurrency, 8),
    optionsConcurrency: 4,
    optionsHours: skipOptions ? 0 : cfg.us.optionsHours,
    optionsTop: cfg.us.optionsTop,
    limit,
    log,
  });
  try {
    await engine.init();
    await engine.refresh('5d');
    if (engine.marketData()) {
      await engine.refresh('1d');
      if (!skipOptions) await engine.refreshOptions();
    }
    const data = engine.marketData();
    if (!data || data.assets.length < 5) {
      log('US snapshot skipped: no live US data available');
      return false;
    }
    await writeFile(resolve(outDir, 'us.json'), JSON.stringify(data));
    log(`wrote ${data.assets.length} US names to ${resolve(outDir, 'us.json')}`);
    return true;
  } catch (e) {
    log(`US snapshot skipped (${e instanceof Error ? e.message : e})`);
    return false;
  } finally {
    engine.stop();
  }
}

async function buildCrypto(): Promise<boolean> {
  const cfg = loadConfig();
  try {
    const { data } = await loadCrypto(limit ? Math.min(limit, cfg.crypto.count) : cfg.crypto.count, cfg.crypto.exchange);
    await writeFile(resolve(outDir, 'crypto.json'), JSON.stringify(data));
    log(`wrote ${data.assets.length} crypto perps (${data.source}) to ${resolve(outDir, 'crypto.json')}`);
    return true;
  } catch (e) {
    log(`Crypto snapshot skipped (${e instanceof Error ? e.message : e})`);
    return false;
  }
}

async function main() {
  await mkdir(outDir, { recursive: true });
  const [usOk, cryptoOk] = await Promise.all([buildUs(), buildCrypto()]);
  if (strict && (!usOk || !cryptoOk)) process.exit(1);
}

void main();
