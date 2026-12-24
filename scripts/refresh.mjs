#!/usr/bin/env node
/**
 * Zero-dependency refresher for ai-api-relay-benchmark.
 * Primary source: https://ping4u.cc/api/public/seo-summary.json
 * Live fallback:  https://ping4u.cc/api/public/v1/ai-pricing
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const README_PATH = path.join(ROOT, 'README.md');
const SNAPSHOT_PATH = path.join(ROOT, 'data', 'relay-snapshot.json');
const PRIMARY_URL =
  process.env.PING4U_SUMMARY_URL || 'https://ping4u.cc/api/public/seo-summary.json';
const FALLBACK_URL =
  process.env.PING4U_PRICING_URL || 'https://ping4u.cc/api/public/v1/ai-pricing';

const SCENE_META = {
  'claude-code': { label: 'Claude Code', desc: '高 Prompt Caching 命中 + 原生 Messages 协议' },
  codex: { label: 'Codex CLI', desc: 'OpenAI 兼容分组倍率与长流式稳定性' },
  cursor: { label: 'Cursor', desc: '低延迟折算价与 HTTP/1.1 兼容建议' },
  'gemini-cli': { label: 'Gemini CLI', desc: 'Gemini 家族倍率与防反代风控边界' },
  deepseek: { label: 'DeepSeek', desc: 'DeepSeek 系列高并发倍率与推理延迟对比' },
  grok: { label: 'Grok', desc: 'xAI / Grok 模型分组倍率与稳定性对比' },
  'enterprise-invoice': { label: '企业开票', desc: '明确公示运营主体、支持合规开票站点' },
  openclaw: { label: 'OpenClaw', desc: '高频 Agent 并发与缓存命中率优先' },
  opencode: { label: 'OpenCode', desc: '多模型家族透明计费对比' },
  'cline-roo-code': { label: 'Cline / Roo Code', desc: '原生 Anthropic 协议与大上下文缓存透传' },
  'cherry-studio': { label: 'Cherry Studio', desc: '多模型聚合客户端兼容与端口规范' },
  aider: { label: 'Aider', desc: '长连接稳定性与 `--cache-prompts` 省钱对比' },
  'dify-n8n': { label: 'Dify / n8n', desc: '高并发工作流稳定性与企业开票支持' },
};

const DEFAULT_SCENES = Object.keys(SCENE_META);

export function normalizeRelayData(payload, sourceKind) {
  if (sourceKind === 'seo-summary' && payload?.api_transit) {
    const t = payload.api_transit;
    return {
      source_kind: 'seo-summary',
      generated_at: payload.generated_at || new Date().toISOString().slice(0, 19) + 'Z',
      station_count: Number(t.station_count || 0),
      invoice_station_count: Number(t.invoice_station_count || 0),
      scenes: Array.isArray(t.scenes) && t.scenes.length ? t.scenes : DEFAULT_SCENES,
      url: typeof t.url === 'string' && t.url.startsWith('https://ping4u.cc/')
        ? t.url
        : 'https://ping4u.cc/api-transit',
    };
  }
  const items = Array.isArray(payload?.stations)
    ? payload.stations
    : Array.isArray(payload?.items)
      ? payload.items
      : Array.isArray(payload)
        ? payload
        : [];
  const hasInvoiceField = items.some(
    (s) => typeof s?.invoice === 'boolean' || typeof s?.supports_invoice === 'boolean'
  );
  const invoiceCount = hasInvoiceField
    ? items.filter((s) => Boolean(s?.invoice || s?.supports_invoice)).length
    : null;
  return {
    source_kind: 'v1-ai-pricing',
    generated_at: payload?.generated_at || payload?.updated_at || new Date().toISOString().slice(0, 19) + 'Z',
    station_count: items.length,
    invoice_station_count: invoiceCount,
    scenes: DEFAULT_SCENES,
    url: 'https://ping4u.cc/api-transit',
  };
}

export function renderRelaySection(info) {
  const baseUrl = info.url.replace(/\/$/, '');
  const invoicePart =
    typeof info.invoice_station_count === 'number'
      ? ` ｜ 支持企业开票：**${info.invoice_station_count} 家**`
      : '';
  const lines = [
    `> 快照时间：\`${info.generated_at}\` ｜ 监测活跃中转站：**${info.station_count} 家**${invoicePart} ｜ [打开完整实时测速榜 →](${baseUrl})`,
    '',
    '| 开发工具 / 场景 | 筛选侧重点 | 实时排行榜入口 |',
    '| :--- | :--- | :--- |',
  ];
  for (const slug of info.scenes) {
    const meta = SCENE_META[slug] || { label: slug, desc: '按折算单价与稳定性排序' };
    lines.push(`| **${meta.label}** | ${meta.desc} | [查看 ${meta.label} 实测榜 →](${baseUrl}/${slug}) |`);
  }
  return lines.join('\n');
}

export function replaceMarkedSection(markdown, markerName, content) {
  const start = `<!-- ${markerName}:START -->`;
  const end = `<!-- ${markerName}:END -->`;
  const s = markdown.indexOf(start);
  const e = markdown.indexOf(end);
  if (s < 0 || e < 0 || e < s) {
    throw new Error(`Missing marker pair ${markerName} in README.md`);
  }
  return markdown.slice(0, s + start.length) + '\n' + content.trim() + '\n' + markdown.slice(e);
}

export function updateReadmeContent(readme, info) {
  return replaceMarkedSection(readme, 'AUTO-RELAY', renderRelaySection(info));
}

async function fetchJson(url) {
  const res = await fetch(url, {
    headers: {
      accept: 'application/json',
      'user-agent': 'ai-api-relay-benchmark-bot/1.0 (+https://ping4u.cc)',
    },
    signal: AbortSignal.timeout(20000),
  });
  if (res.status === 404 || res.status === 503) return { status: res.status, data: null };
  if (!res.ok) throw new Error(`HTTP ${res.status} from ${url}`);
  return { status: res.status, data: await res.json() };
}

async function main() {
  const args = process.argv.slice(2);
  const dryRun = args.includes('--dry-run');
  const fixtureIdx = args.indexOf('--fixture');
  const fixturePath = fixtureIdx >= 0 ? args[fixtureIdx + 1] : null;

  let info = null;
  if (fixturePath) {
    const raw = JSON.parse(readFileSync(fixturePath, 'utf8'));
    info = normalizeRelayData(raw, raw.api_transit ? 'seo-summary' : 'v1-ai-pricing');
  } else {
    const primary = await fetchJson(PRIMARY_URL);
    if (primary.data?.api_transit) {
      info = normalizeRelayData(primary.data, 'seo-summary');
    } else {
      const fb = await fetchJson(FALLBACK_URL);
      if (fb.data) {
        info = normalizeRelayData(fb.data, 'v1-ai-pricing');
      } else {
        console.log(
          `Both ${PRIMARY_URL} (HTTP ${primary.status}) and ${FALLBACK_URL} (HTTP ${fb.status}) unavailable; keeping README unchanged.`
        );
        return;
      }
    }
  }

  const nextReadme = updateReadmeContent(readFileSync(README_PATH, 'utf8'), info);
  if (dryRun) {
    console.log(renderRelaySection(info));
    return;
  }

  mkdirSync(path.dirname(SNAPSHOT_PATH), { recursive: true });
  writeFileSync(SNAPSHOT_PATH, JSON.stringify(info, null, 2) + '\n', 'utf8');
  writeFileSync(README_PATH, nextReadme, 'utf8');
  console.log(
    `Updated README.md and data/relay-snapshot.json (${info.station_count} stations via ${info.source_kind}).`
  );
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
