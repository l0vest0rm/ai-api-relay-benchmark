# GitHub 上线与 Topics 配置说明

确认本地文件无误后，选择要发布到的 GitHub 账号（例如 `l0vest0rm` 或 `aczure-ops`）执行以下命令推送并配置 SEO Topics：

```bash
cd /Users/mavin/Documents/ChatGPT/R2D/ai-api-relay-benchmark

# 1. 创建公开仓库并推送 main 分支（将 l0vest0rm 替换为目标账号或组织名）
gh repo create l0vest0rm/ai-api-relay-benchmark \
  --public \
  --source=. \
  --remote=origin \
  --push \
  --description "AI API 中转站倍率、Prompt Caching 命中率验真脚本与 10 大客户端（Claude Code / Codex / Cursor / OpenCode / Cline）接入配置手册"

# 2. 设置 Homepage 与高意图搜索 Topics
gh repo edit l0vest0rm/ai-api-relay-benchmark \
  --homepage "https://ping4u.cc/api-transit" \
  --add-topic claude-code \
  --add-topic codex \
  --add-topic cursor \
  --add-topic opencode \
  --add-topic api-relay \
  --add-topic prompt-caching \
  --add-topic llm-api \
  --add-topic ping4u

# 3. 手动触发一次每日快照工作流验证
gh workflow run refresh.yml --repo l0vest0rm/ai-api-relay-benchmark
```
