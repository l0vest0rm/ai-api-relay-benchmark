# AI API Relay Benchmark · AI API 中转站倍率、Prompt Caching 验真与 10 大客户端配置手册

> 面向 Coding Agent 与工程开发者的中立 API 中转站评估与排障工具箱：
> - 拆解 **充值汇率 × 分组倍率 × Prompt Caching 命中率** 真实成本公式；
> - 提供零依赖本地 **`scripts/check-relay.sh`** 四维验真脚本（查响应 `model`、测 Prompt Caching `cache_read_input_tokens`、排 401/402/403/529）；
> - 收录 **10 大主流开发工具** 标准接入配置模板（Claude Code / Codex CLI / Cursor / OpenCode / OpenClaw / Cline & Roo Code / Cherry Studio / Aider / Dify & n8n / Gemini CLI）。
>
> 实时多站点分组倍率、Prompt Caching 命中率、企业开票资质与本机浏览器直连测速请访问 **[Ping4U API 中转站实时榜](https://ping4u.cc/api-transit?utm_source=github&utm_medium=ai-api-relay-benchmark&utm_campaign=readme)**、**[订阅 vs API 回本计算器](https://ping4u.cc/calculator/subscription-vs-api?utm_source=github&utm_medium=ai-api-relay-benchmark&utm_campaign=readme)** 与 **[Ping4U AI Labs](https://ping4u.cc/lab?utm_source=github&utm_medium=ai-api-relay-benchmark&utm_campaign=readme)**。

---

## 一、实时中转站覆盖快照（自动同步）

> 数据源优先拉取 `https://ping4u.cc/api/public/seo-summary.json`（兼容回退 `https://ping4u.cc/api/public/v1/ai-pricing`），由 GitHub Actions 每日自动刷新。

<!-- AUTO-RELAY:START -->
> 快照时间：`2027-01-02T10:39:44Z` ｜ 监测活跃中转站：**43 家** ｜ 支持企业开票：**28 家** ｜ [打开完整实时测速榜 →](https://ping4u.cc/api-transit)

| 开发工具 / 场景 | 筛选侧重点 | 实时排行榜入口 |
| :--- | :--- | :--- |
| **Claude Code** | 高 Prompt Caching 命中 + 原生 Messages 协议 | [查看 Claude Code 实测榜 →](https://ping4u.cc/api-transit/claude-code) |
| **Codex CLI** | OpenAI 兼容分组倍率与长流式稳定性 | [查看 Codex CLI 实测榜 →](https://ping4u.cc/api-transit/codex) |
| **Cursor** | 低延迟折算价与 HTTP/1.1 兼容建议 | [查看 Cursor 实测榜 →](https://ping4u.cc/api-transit/cursor) |
| **Gemini CLI** | Gemini 家族倍率与防反代风控边界 | [查看 Gemini CLI 实测榜 →](https://ping4u.cc/api-transit/gemini-cli) |
| **DeepSeek** | DeepSeek 系列高并发倍率与推理延迟对比 | [查看 DeepSeek 实测榜 →](https://ping4u.cc/api-transit/deepseek) |
| **Grok** | xAI / Grok 模型分组倍率与稳定性对比 | [查看 Grok 实测榜 →](https://ping4u.cc/api-transit/grok) |
| **企业开票** | 明确公示运营主体、支持合规开票站点 | [查看 企业开票 实测榜 →](https://ping4u.cc/api-transit/enterprise-invoice) |
| **OpenClaw** | 高频 Agent 并发与缓存命中率优先 | [查看 OpenClaw 实测榜 →](https://ping4u.cc/api-transit/openclaw) |
| **OpenCode** | 多模型家族透明计费对比 | [查看 OpenCode 实测榜 →](https://ping4u.cc/api-transit/opencode) |
| **Cline / Roo Code** | 原生 Anthropic 协议与大上下文缓存透传 | [查看 Cline / Roo Code 实测榜 →](https://ping4u.cc/api-transit/cline-roo-code) |
| **Cherry Studio** | 多模型聚合客户端兼容与端口规范 | [查看 Cherry Studio 实测榜 →](https://ping4u.cc/api-transit/cherry-studio) |
| **Aider** | 长连接稳定性与 `--cache-prompts` 省钱对比 | [查看 Aider 实测榜 →](https://ping4u.cc/api-transit/aider) |
| **Dify / n8n** | 高并发工作流稳定性与企业开票支持 | [查看 Dify / n8n 实测榜 →](https://ping4u.cc/api-transit/dify-n8n) |
<!-- AUTO-RELAY:END -->

---

## 二、为什么「1 元充 1 刀」实际可能贵 3–5 倍？（Prompt Caching 盈亏测算）

真实 API 成本不是看充值页面标价，而是同时算三项：

`真实单次成本 = 充值折算单价（¥/刀） × 模型分组倍率 × 有效未命中缓存系数`

以一次典型 Claude Code / OpenCode 多文件重构（每轮携带 100K 上下文、连续 30 轮，总输入 300 万 Token，缓存读取按 0.1× 计费）为例：

| 中转渠道缓存表现 | 等效计费输入量 | 相对原生满血缓存的成本倍数 | 典型风险与信号 |
| :--- | :--- | :--- | :--- |
| **原生直连 / 高透传（90% 命中）** | 30 万原价 + 270 万 × 0.1 = **57 万** | **1.0×（基准）** | 响应返回稳定的 `cache_read_input_tokens` |
| **跨池轮询 / 半缓存（50% 命中）** | 150 万原价 + 150 万 × 0.1 = **165 万** | **2.89×** | 看似 0.5× 低价，实付账单反而贵过官价 |
| **协议转译 / 无缓存（0% 命中）** | 300 万全价 = **300 万** | **5.26×** | 常伴随 `400 Invalid signature in thinking block` 与频繁断流 |

详细对比与选型逻辑见：[AI API 中转站与第三方订阅怎么选？倍率、缓存与全球地区价核对指南](https://ping4u.cc/article/ai-api-relay-rate-benchmark-and-subscription-price-guide)。

---

## 三、本地 30 秒四维验真脚本（Key 绝不离开本机）

拿到任何中转站测试 Key 后，在大额充值前先跑一遍 `scripts/check-relay.sh`：

```bash
chmod +x scripts/check-relay.sh

# 1. 验证 OpenAI 兼容协议（/v1/models + chat/completions model 回显）
RELAY_BASE_URL="https://your-relay.example.com/v1" \
RELAY_API_KEY="sk-your-local-key" \
RELAY_PROTOCOL="openai" \
RELAY_MODEL="gpt-5" \
./scripts/check-relay.sh

# 2. 验证 Anthropic 原生 Messages 协议（含两轮连续请求实测 cache_read_input_tokens）
RELAY_BASE_URL="https://your-relay.example.com" \
RELAY_API_KEY="sk-your-local-key" \
RELAY_PROTOCOL="anthropic" \
RELAY_MODEL="claude-sonnet-4-5" \
./scripts/check-relay.sh
```

脚本仅向你指定的 `RELAY_BASE_URL` 发 1–2 条最小探针请求，检查：
1. HTTP 状态码与首包延迟（识别 `401`、`402`、`403 Client not allowed`、`529 Overloaded`）；
2. 响应体真实 `model` 字段是否与请求模型一致；
3. Anthropic 协议下两轮相同长前缀请求是否实际命中 `cache_read_input_tokens > 0`；
4. 是否夹杂 Cloudflare HTML 拦截页而非标准 JSON。

---

## 四、10 大主流 AI 开发工具接入配置速查

完整复制粘贴配置与避坑细节见 **[`configs/10-clients-guide.md`](./configs/10-clients-guide.md)** 及 **[`configs/claude-code.env.example`](./configs/claude-code.env.example)**：

| # | 客户端工具 | 推荐协议 | 关键配置入口 / 环境变量 | 常见避坑重点 | 实时中转榜 |
| :---: | :--- | :--- | :--- | :--- | :--- |
| 1 | **Claude Code** | Anthropic Messages | `ANTHROPIC_BASE_URL` + `ANTHROPIC_AUTH_TOKEN` | 切勿与 `ANTHROPIC_API_KEY` 混用；勿带多余 `/v1` | [Claude Code 榜](https://ping4u.cc/api-transit/claude-code) |
| 2 | **Codex CLI** | OpenAI Responses / Chat | `~/.codex/config.toml` + `OPENAI_API_KEY` | 与 ChatGPT OAuth 订阅切换前先清冲突环境变量 | [Codex 榜](https://ping4u.cc/api-transit/codex) |
| 3 | **Cursor** | OpenAI Compatible | Settings → Models → Override OpenAI Base URL | 遇 `Connection failed` 先勾 `Disable HTTP/2` | [Cursor 榜](https://ping4u.cc/api-transit/cursor) |
| 4 | **OpenCode** | Anthropic / OpenAI | `~/.config/opencode/opencode.json` | 按模型家族配独立 provider 避免协议转译丢缓存 | [OpenCode 榜](https://ping4u.cc/api-transit/opencode) |
| 5 | **OpenClaw** | Anthropic / OpenAI | `openclaw.json` providers 配置 | 优先选支持长流式与高缓存的稳定分组 | [OpenClaw 榜](https://ping4u.cc/api-transit/openclaw) |
| 6 | **Cline / Roo Code** | Anthropic / OpenAI | 扩展设置 → API Provider → OpenAI Compatible / Anthropic | 开启 Prompt Caching 选项并核对上下文窗口上限 | [API 中转总榜](https://ping4u.cc/api-transit) |
| 7 | **Cherry Studio** | Anthropic / OpenAI / Gemini | 模型服务 → 自定义提供商 | 注意部分中转需去掉或补全 `/v1` 后缀 | [API 中转总榜](https://ping4u.cc/api-transit) |
| 8 | **Aider** | OpenAI / Anthropic | `OPENAI_API_BASE` / `ANTHROPIC_API_KEY` | 开启 `--cache-prompts` 验证缓存是否生效 | [API 中转总榜](https://ping4u.cc/api-transit) |
| 9 | **Dify / n8n** | OpenAI Compatible | Model Provider → OpenAI-API-compatible | 调大长推理节点超时（建议 ≥ 120s）防中途 504 | [企业开票榜](https://ping4u.cc/api-transit/enterprise-invoice) |
| 10 | **Gemini CLI** | Gemini Native | `GEMINI_API_KEY` + 自定义 endpoint | 严禁拿个人 Google AI 订阅反代，防 `403 TOS_VIOLATION` | [Gemini CLI 榜](https://ping4u.cc/api-transit/gemini-cli) |

---

## 五、中转站高频报错 10 秒排障直达

- `400 Invalid signature in thinking block` → [两步急救与中转协议根治方案](https://ping4u.cc/article/error-claude-400-invalid-signature-thinking-block)
- `403 Client not allowed`（Claude Code 升级后）→ [请求头拦截排查与四维模型验真](https://ping4u.cc/article/error-claude-code-relay-403-client-not-allowed)
- `401 Invalid API key / authentication_error` → [环境变量残留冲突修复指南](https://ping4u.cc/article/error-relay-401-invalid-api-key-conflict)
- `402 insufficient_balance / 账户有余额却报额度不足` → [单令牌配额与分组预扣排查](https://ping4u.cc/article/error-relay-402-insufficient-balance-token-quota)
- `429 rate_limit_error / concurrency limit exceeded` → [三类限流拆解与降并发实操](https://ping4u.cc/article/error-429-rate-limit-concurrency-exceeded)
- `stream disconnected before completion / ETIMEDOUT` → [三步止断流排查](https://ping4u.cc/article/error-stream-disconnected-timeout)
- `529 Overloaded` → [Anthropic 官方过载定性与备用路由](https://ping4u.cc/article/error-claude-529-overloaded)
- 更多 55+ 报错粘贴原文秒查 → **[Ping4U AI 报错码速查大全](https://ping4u.cc/errors)**

> **更多官方开源工具与多模型本地工作空间**：浏览 **[Ping4U AI Labs](https://ping4u.cc/lab)**（汇总 PingTodo、mcpd、浏览器直连 API Key 验真、58+ 报错速查、本机 IP 体检及开源规则套件）；如果你同时维护 Claude Code、Codex、OpenCode 与多组 API 中转，也可配合免费的跨端原生工作空间 **[Ping4U（R2D Code 客户端）](https://ping4u.cc/ping4u/)** 统一管理会话、Routing 路由与手机端安全远控。

---

## 本地运行与测试

```bash
# 刷新中转站覆盖快照（支持 --dry-run）
node scripts/refresh.mjs

# 运行单元测试
node --test scripts/refresh.test.mjs

# 校验 Shell 验真脚本语法
bash -n scripts/check-relay.sh
```

---

## License

[MIT](./LICENSE)
