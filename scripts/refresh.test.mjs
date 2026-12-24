import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { normalizeRelayData, updateReadmeContent } from './refresh.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('normalizes seo-summary payload and renders idempotent README section', () => {
  const info = normalizeRelayData(
    {
      generated_at: '2026-12-24T04:00:00Z',
      api_transit: {
        station_count: 43,
        invoice_station_count: 11,
        scenes: ['claude-code', 'codex', 'cursor', 'opencode', 'enterprise-invoice'],
        url: 'https://ping4u.cc/api-transit',
      },
    },
    'seo-summary'
  );
  const readme = readFileSync(path.join(ROOT, 'README.md'), 'utf8');
  const once = updateReadmeContent(readme, info);
  const twice = updateReadmeContent(once, info);
  assert.equal(once, twice);
  assert.match(once, /\*\*43 家\*\*/);
  assert.match(once, /\*\*11 家\*\*/);
  assert.match(once, /https:\/\/ping4u\.cc\/api-transit\/claude-code/);
});

test('normalizes fallback v1/ai-pricing station list cleanly', () => {
  const info = normalizeRelayData(
    {
      updated_at: '2026-12-24T04:00:00Z',
      stations: [
        { slug: 'a', invoice: true },
        { slug: 'b', invoice: false },
      ],
    },
    'v1-ai-pricing'
  );
  assert.equal(info.station_count, 2);
  assert.equal(info.invoice_station_count, 1);
});
