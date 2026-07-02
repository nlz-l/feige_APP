---
name: security-audit
description: 安全审计 — 检查代码中的敏感信息泄露、注入漏洞、配置风险和 Electron 安全问题
---

# 安全审计技能

## 概述

对飞鸽记账项目（Electron + React + TypeScript + SQLite）进行全面的安全审计，发现并报告潜在的安全隐患。

---

## 检查清单

### 1. 🔑 敏感信息泄露

检测代码中是否包含以下硬编码的敏感信息：

| 检测项 | 匹配模式 | 风险等级 |
|------|------|:--:|
| GitHub Token | `ghp_`、`github_pat_` 开头字符串 | 🔴 严重 |
| API Key | `api_key`、`apiKey`、`API_KEY` 赋值为字面量字符串 | 🔴 严重 |
| 密码 | `password`、`passwd`、`pwd` 赋值为字面量字符串 | 🔴 严重 |
| 私钥 | `-----BEGIN RSA PRIVATE KEY-----`、`-----BEGIN EC PRIVATE KEY-----` | 🔴 严重 |
| JWT Secret | `jwt_secret`、`JWT_SECRET`、`secret` 赋值为字面量字符串 | 🔴 严重 |
| 数据库密码 | `db_password`、`DATABASE_URL` 包含密码 | 🟠 高危 |
| Token/AccessToken | `token`、`access_token` 赋值为字面量字符串（排除变量名引用） | 🟠 高危 |
| 内网地址 | `192.168.`、`10.0.`、`172.16-31.` 开头的 IP 地址 | 🟡 注意 |
| 邮箱地址 | `xxx@xxx.com` 格式的个人邮箱 | 🟡 注意 |

**排除规则：**
- `.env.example`、`.gitignore`、`CLAUDE.md` 中的示例值
- 代码注释中的示例值（标注 `example` / `示例`）
- 空字符串或 `'secret'` / `'password'` 这类占位符（标注为"建议替换"）

### 2. 💉 SQL 注入漏洞

针对 `src/main/database.ts` 和 `src/main/index.ts` 重点检查：

| 检测项 | 说明 | 风险等级 |
|------|------|:--:|
| 字符串拼接 SQL | 使用 `+` 或模板字符串拼接用户输入到 SQL 语句中 | 🔴 严重 |
| 未参数化的查询 | SQL 语句中包含 `${变量}` 或 `+ 变量 +` 而非使用 `?` 占位符 | 🔴 严重 |
| 动态表名/列名 | 用户输入直接用作表名、列名、ORDER BY 字段 | 🟠 高危 |
| LIKE 注入 | LIKE 查询中未转义 `%` 和 `_` 通配符 | 🟡 注意 |

**检测时注意：**
- 本项目使用 `execQuery(sql, params)` 和 `execRun(sql, params)` 带 `?` 占位符的参数化查询 — **这是安全的**
- 需确认所有 SQL 查询都使用了参数化方式，没有遗漏
- LIKE 查询中 `%${keyword}%` 通过参数绑定传递是安全的

### 3. 📁 配置文件敏感信息

检查以下文件：

| 文件 | 检查内容 |
|------|------|
| `.github_token` | 是否存在且包含有效 token（应该在 `.gitignore` 中） |
| `electron-builder.yml` | 是否包含签名证书密码、环境变量 |
| `package.json` | `scripts` 中是否硬编码密钥/token |
| `.env` / `.env.local` | 是否存在（应该在 `.gitignore` 中） |
| `settings.json` / `settings.local.json` | Claude Code 配置中无敏感信息 |

### 4. ⚡ Electron 安全

针对 `src/main/index.ts` 检查：

| 检测项 | 安全配置 | 风险等级 |
|------|------|:--:|
| `contextIsolation` | 应为 `true`（本项目 ✅ 已设置） | 🔴 严重 |
| `nodeIntegration` | 应为 `false` 或不设置（本项目 ✅ 未开启） | 🔴 严重 |
| `sandbox` | 应为 `true`（本项目 ⚠️ 为 `false`） | 🟠 高危 |
| `webSecurity` | 不应设为 `false`（本项目 ✅ 未禁用） | 🟠 高危 |
| `allowRunningInsecureContent` | 不应设为 `true`（本项目 ✅ 未开启） | 🟠 高危 |
| CSP 内容安全策略 | 是否设置了合理的 CSP 头部 | 🟡 注意 |
| `openExternal` | 是否正确处理外部链接（本项目 ✅ 使用 `shell.openExternal`） | 🟡 注意 |
| `will-navigate` / `new-window` | 是否阻止了任意页面导航（本项目 ✅ 使用 `setWindowOpenHandler`） | 🟡 注意 |

### 5. 🔓 其他安全隐患

| 检测项 | 说明 |
|------|------|
| `eval()` / `new Function()` | 动态执行代码，应避免 |
| `innerHTML` / `dangerouslySetInnerHTML` | XSS 风险 |
| `fs.writeFile` 路径穿越 | 用户输入直接拼接到文件路径中 |
| `require()` 动态参数 | `require(用户输入)` 可能导致代码执行 |
| 调试代码残留 | `console.log` 中输出敏感数据 |
| 依赖包版本 | 检查 `package.json` 中是否有已知漏洞的包版本 |

---

## 审计流程

1. **扫描目标文件** — `.ts`、`.tsx`、`.json`、`.yml`、`.js`、`.md`
   - 排除：`node_modules/`、`dist/`、`out/`、`.git/`
2. **模式匹配** — 按上述规则逐项检查
3. **人工确认** — 标记但排除已知安全的用法（参数化查询、示例值等）
4. **生成报告** — 输出分级的审计结果

---

## 输出格式

```
## 🛡️ 安全审计报告

### 🔴 严重（需立即修复）
| 文件:行号 | 问题 | 详情 |
|------|------|------|
| database.ts:78 | 硬编码 Token | 发现 `ghp_xxxx` GitHub Token |

### 🟠 高危（建议尽快修复）
| 文件:行号 | 问题 | 详情 |
|------|------|------|

### 🟡 注意（建议关注）
| 文件:行号 | 问题 | 详情 |
|------|------|------|

### ✅ 已确认安全
- SQL 查询全部使用参数化方式 ✅
- contextIsolation 已启用 ✅
- ...

### 汇总
- 严重：X 个
- 高危：X 个
- 注意：X 个
```

---

## 使用方式

用户可以说：
- "/security-audit" 或 "安全检查" — 对整个项目进行全面审计
- "检查敏感信息泄露" — 只检查敏感信息
- "检查 SQL 注入" — 只检查 SQL 相关
- "检查 Electron 安全配置" — 只检查 Electron 相关
