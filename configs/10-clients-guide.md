# 10 大主流 AI 开发工具接入 API 中转站配置速查

> 安全提示：任何时候都不要把真实 API Key 提交到 Git 仓库或截图发到公开群；接入任何第三方中转前，建议先跑一遍 `../scripts/check-relay.sh` 验证模型回显与 Prompt Caching。

## 1. Claude Code
- 配置文件：`~/.claude/settings.json` 或 Shell 环境变量（参考 [`claude-code.env.example`](./claude-code.env.example)）。
- 关键原则：不要同时设置 `ANTHROPIC_API_KEY` 与 `ANTHROPIC_AUTH_TOKEN`；`ANTHROPIC_BASE_URL` 末尾不要多写 `/v1`。
- 常见报错：[403 Client not allowed](https://ping4u.cc/article/error-claude-code-relay-403-client-not-allowed) · [400 Invalid signature in thinking block](https://ping4u.cc/article/error-claude-400-invalid-signature-thinking-block) · [401 环境变量冲突](https://ping4u.cc/article/error-relay-401-invalid-api-key-conflict)。

## 2. Codex CLI
- 在 `~/.codex/config.toml` 中配置自定义 `model_providers` 的 `base_url` 与 `env_key`（如 `OPENAI_API_KEY`）。
- 避免同时混用 ChatGPT 订阅 OAuth 与中转 Key 续跑同一长会话（防风控降智与令牌冲突）。
- 实时中转榜：[Codex 中转站榜](https://ping4u.cc/api-transit/codex)。

## 3. Cursor
- 打开 `Settings → Models → OpenAI API Key`，勾选 `Override OpenAI Base URL` 填入中转站 `/v1` 地址。
- 遇到 `Connection failed` 或 `sslv3 alert handshake failure`：在设置搜索 `HTTP/2` 勾选 `Disable HTTP/2`（详见 [Cursor 关 HTTP/2 实操](https://ping4u.cc/article/error-cursor-connection-failed-disable-http2)）。
- 实时中转榜：[Cursor 中转站榜](https://ping4u.cc/api-transit/cursor)。

## 4. OpenCode
- 在 `~/.config/opencode/opencode.json` 为 Anthropic（原生 Messages 协议）与 OpenAI 分别配置 provider `baseURL` 与 `apiKey`。
- Claude 模型强烈建议走原生 Anthropic 协议入口，避免 OpenAI 协议转译丢失 Prompt Caching。
- 实时中转榜：[OpenCode 中转站榜](https://ping4u.cc/api-transit/opencode)。

## 5. OpenClaw
- 在 `openclaw.json` 中配置自定义 provider 的 `baseUrl`、`apiKey` 与 `api` 类型（Anthropic / OpenAI）。
- 高频后台 Agent 建议优先选择 24h 在线率高、并发限额宽裕且支持缓存透传的分组（[OpenClaw 中转榜](https://ping4u.cc/api-transit/openclaw)）。

## 6. Cline / Roo Code
- 在 VS Code 扩展设置中：Claude 模型优先选 `Anthropic` provider 并勾选 `Use custom base URL`（可保留原生 Prompt Caching）；OpenAI 模型选 `OpenAI Compatible`。
- 遇 `400 context_length_exceeded` 检查中转分组实际窗口上限（[上下文超长排查](https://ping4u.cc/article/error-400-context-length-exceeded-truncated)）。

## 7. Cherry Studio
- 在「设置 → 模型服务 → 添加自定义提供商」中按模型家族分别建 Anthropic / OpenAI / Gemini 提供商，点击「检测」验证连通性与模型列表。
- 如提示 404，检查 Base URL 是否多拼或漏拼了 `/v1`（部分客户端末尾加 `#` 可禁止自动补路径）。

## 8. Aider
- OpenAI 协议：`export OPENAI_API_BASE="https://your-relay.example.com/v1"` + `export OPENAI_API_KEY="sk-..."`
- Anthropic 协议：`export ANTHROPIC_API_BASE="https://your-relay.example.com"` + `export ANTHROPIC_API_KEY="sk-..."`，启动时加 `--cache-prompts` 显著省钱。

## 9. Dify / n8n
- Dify 在「模型供应商 → OpenAI-API-compatible」添加自定义模型与 Base URL；n8n 在 OpenAI Credentials 中修改 `Base URL`。
- 生产工作流务必把 HTTP Timeout 调至 ≥ 120 秒，并配置企业可开票的稳定渠道（[企业开票中转站榜](https://ping4u.cc/api-transit/enterprise-invoice)）。

## 10. Gemini CLI
- 仅使用正规 API Key（AI Studio / Vertex / 透明 API 网关）配置 `GEMINI_API_KEY`，**严禁**拿个人 Google AI Pro/Ultra 订阅 OAuth 接入第三方反代桥接工具（防 [`403 TOS_VIOLATION`](https://ping4u.cc/article/error-403-tos-violation-antigravity)）。
- 实时中转榜：[Gemini CLI 中转站榜](https://ping4u.cc/api-transit/gemini-cli)。
