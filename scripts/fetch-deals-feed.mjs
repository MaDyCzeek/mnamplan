#!/usr/bin/env node
/**
 * Daily Czech supermarket deals & flyers collector for MňamPlán.
 * Runs via GitHub Actions cron (06:00 CET) at 0 Kč cost and writes web/public/akce.json.
 * Includes strict per-store filtering and fail-safe retention of previous valid data if a store temporarily fails.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const outFile = path.join(rootDir, 'web', 'public', 'akce.json');

const USER_AGENT =
  'Mozilla/5.0 (Linux; Android 14; Mobile) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36';

const STORE_CONFIGS = [
  { id: 'lidl', kupiSlug: 'lidl', matchTokens: ['lidl'] },
  { id: 'kaufland', kupiSlug: 'kaufland', matchTokens: ['kaufland'] },
  { id: 'penny', kupiSlug: 'penny-market', matchTokens: ['penny'] },
  { id: 'tesco', kupiSlug: 'tesco', matchTokens: ['tesco'] },
  { id: 'albert', kupiSlug: 'albert', matchTokens: ['albert'] },
  { id: 'billa', kupiSlug: 'billa', matchTokens: ['billa'] },
];

const PAGES_PER_STORE = 4;

function decodeHtml(str) {
  return String(str || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&ndash;/gi, '–')
    .replace(/&mdash;/gi, '—')
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCharCode(parseInt(dec, 10)))
    .replace(/\s+/g, ' ')
    .trim();
}

let diagnosticLogged = false;

async function fetchHtml(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const res = await fetch(url, {
      headers: {
        'User-Agent': USER_AGENT,
        'Accept-Language': 'cs-CZ,cs;q=0.9',
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      },
      signal: controller.signal,
    });
    const text = await res.text();
    if (!res.ok) {
      if (!diagnosticLogged) {
        diagnosticLogged = true;
        console.log(
          `[DIAG] url=${url} status=${res.status} server=${res.headers.get('server') || '-'} cf-ray=${res.headers.get('cf-ray') || '-'} location=${res.headers.get('location') || '-'} body=${JSON.stringify(text.slice(0, 200))}`
        );
      }
      return '';
    }
    if (!text.includes('log_discount') && !url.includes('/letaky/') && !diagnosticLogged) {
      diagnosticLogged = true;
      console.log(
        `[DIAG] url=${url} status=${res.status} len=${text.length} server=${res.headers.get('server') || '-'} body=${JSON.stringify(text.slice(0, 200))}`
      );
    }
    return text;
  } catch (err) {
    if (!diagnosticLogged) {
      diagnosticLogged = true;
      console.log(`[DIAG] url=${url} error=${String(err)}`);
    }
    return '';
  } finally {
    clearTimeout(timer);
  }
}

function parseDealsFromHtml(html, matchTokens, seen) {
  const deals = [];
  if (!html) return deals;
  const blocks = html.split('class="log_discount grid_discounts"');
  const shopRe = /grid_discounts_shop_name[^>]*>[\s\S]*?<a[^>]*>([^<]+)</i;
  const nameRe = /grid_discounts_product_name[^>]*>([\s\S]*?)<\/div>/i;
  const priceRe = /grid_discounts_price"[^>]*>([\s\S]*?)<\/div>/i;
  const pctRe = /grid_discounts_percentage_in[^>]*>([\s\S]*?)<\/span>/i;
  const valRe = /grid_discounts_validity[^>]*>([\s\S]*?)<\/span>/i;

  for (let i = 1; i < blocks.length; i++) {
    const b = blocks[i].slice(0, 3500);
    const shop = decodeHtml(shopRe.exec(b)?.[1] || '');
    const name = decodeHtml(nameRe.exec(b)?.[1] || '');
    const priceRaw = decodeHtml(priceRe.exec(b)?.[1] || '');
    const discountPct = decodeHtml(pctRe.exec(b)?.[1] || '');
    const validity = decodeHtml(valRe.exec(b)?.[1] || '');

    if (!name || !priceRaw) continue;
    const shopLow = shop.toLowerCase();
    if (!matchTokens.some((tok) => shopLow.includes(tok))) continue;

    const dedupeKey = `${shopLow}|${name.toLowerCase()}|${priceRaw.toLowerCase()}`;
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);

    deals.push({ shop, name, priceRaw, discountPct, validity });
  }
  return deals;
}

function parseFlyersFromHtml(html, storeId) {
  const flyers = [];
  if (!html) return flyers;
  const seen = new Set();
  const re = /<a[^>]+href="(\/letak\/[^"]+)"[^>]*>([\s\S]*?)<\/a>/gi;
  let m;
  while ((m = re.exec(html)) !== null) {
    const href = m[1];
    const title = decodeHtml(m[2]);
    if (!title || title.length < 4) continue;
    if (seen.has(href)) continue;
    seen.add(href);
    flyers.push({
      shop: storeId,
      title,
      url: `https://www.kupi.cz${href}`,
    });
    if (flyers.length >= 8) break;
  }
  return flyers;
}

async function fetchStore(cfg) {
  const seen = new Set();
  const deals = [];

  const pageUrls = [];
  for (let p = 1; p <= PAGES_PER_STORE; p++) {
    pageUrls.push(p === 1 ? `https://www.kupi.cz/slevy/${cfg.kupiSlug}` : `https://www.kupi.cz/slevy/${cfg.kupiSlug}?page=${p}`);
  }

  const [pagesHtml, flyersHtml] = await Promise.all([
    Promise.all(pageUrls.map((u) => fetchHtml(u))),
    fetchHtml(`https://www.kupi.cz/letaky/${cfg.kupiSlug}`),
  ]);

  for (const html of pagesHtml) {
    deals.push(...parseDealsFromHtml(html, cfg.matchTokens, seen));
  }
  const flyers = parseFlyersFromHtml(flyersHtml, cfg.id);
  return { deals, flyers };
}

function loadPreviousFeed() {
  try {
    if (fs.existsSync(outFile)) {
      return JSON.parse(fs.readFileSync(outFile, 'utf8'));
    }
  } catch {
    // ignore corrupt previous feed
  }
  return null;
}

async function main() {
  const prev = loadPreviousFeed();
  const storesOut = {};
  let totalDeals = 0;

  for (const cfg of STORE_CONFIGS) {
    const { deals, flyers } = await fetchStore(cfg);
    if (deals.length >= 5) {
      storesOut[cfg.id] = {
        fetchedAt: Date.now(),
        deals,
        flyers,
      };
      console.log(`✓ ${cfg.id}: ${deals.length} deals, ${flyers.length} flyers`);
      totalDeals += deals.length;
    } else if (prev?.stores?.[cfg.id]?.deals?.length) {
      storesOut[cfg.id] = prev.stores[cfg.id];
      console.warn(`⚠ ${cfg.id}: live fetch returned ${deals.length} deals — keeping previous ${storesOut[cfg.id].deals.length} valid deals.`);
      totalDeals += storesOut[cfg.id].deals.length;
    } else {
      storesOut[cfg.id] = { fetchedAt: Date.now(), deals, flyers };
      console.warn(`⚠ ${cfg.id}: ${deals.length} deals found (no previous cache).`);
      totalDeals += deals.length;
    }
  }

  if (totalDeals === 0 && prev?.stores) {
    console.warn('All live fetches returned 0 deals — preserving previous akce.json untouched.');
    return;
  }

  const payload = {
    schemaVersion: 1,
    fetchedAt: Date.now(),
    generatedAt: new Date().toISOString(),
    source: 'kupi.cz-daily-feed',
    stores: storesOut,
  };

  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  fs.writeFileSync(outFile, JSON.stringify(payload), 'utf8');
  console.log(`Saved ${outFile} (${totalDeals} total deals across ${Object.keys(storesOut).length} stores).`);
}

main().catch((err) => {
  console.error('Deals feed fetch failed:', err);
  process.exitCode = 0; // non-fatal so CI/CD still deploys app cleanly
});
