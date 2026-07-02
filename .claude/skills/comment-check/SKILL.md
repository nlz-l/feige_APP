---
name: comment-check
description: 注释检查 — 检查代码注释是否完整，确保每个函数和核心逻辑都有详细注释
---

# 注释检查技能

## 概述

检查飞鸽记账项目代码中的注释完整度，确保代码可读性和可维护性。

## 注释标准

### 1. 函数注释（必须）

每个函数/方法必须包含以下内容：

```ts
/**
 * 从本地数据库加载所有账单数据
 *
 * 根据筛选条件（月份、分类、关键词）查询 bills 表，
 * 同时 JOIN categories 表获取分类名称和图标。
 * 结果按日期倒序排列，最新的排在最前面。
 *
 * @param filters - 筛选条件对象
 * @param filters.startDate - 开始日期（YYYY-MM-DD），可选
 * @param filters.endDate - 结束日期（YYYY-MM-DD），可选
 * @param filters.categoryId - 筛选的分类 ID，可选
 * @param filters.keyword - 搜索关键词（模糊匹配备注和分类名），可选
 * @returns 匹配的账单记录数组，没找到返回空数组
 */
export async function getBills(filters?: FilterOptions): Promise<BillRecord[]> {
  // ...
}
```

**简化版**（简单函数可用一句话）：

```ts
/** 判断金额是否超出月度预算上限 */
function isOverBudget(expense: number, budget: number): boolean {
  return expense >= budget
}
```

### 2. 核心逻辑注释（必须）

关键代码块必须写注释，说明 **"做了什么"** 和 **"为什么这样做"**：

```ts
// 获取当前月份的开始和结束日期
// 例如 7 月 → 2026-07-01 至 2026-07-31
const startDate = filterMonth.startOf('month').format('YYYY-MM-DD')
const endDate = filterMonth.endOf('month').format('YYYY-MM-DD')

// 按日期分组：如果当前账单和上一条是同一天，追加到同一组
// 否则创建新的日期分组
const last = groupedBills[groupedBills.length - 1]
if (last && last.date === bill.date) {
  last.items.push(bill)
} else {
  groupedBills.push({ date: bill.date, items: [bill], ... })
}
```

### 3. 复杂/易错代码注释（必须）

容易产生歧义或容易出错的代码，必须解释清楚：

```ts
// sql.js 使用 require() 动态加载而非 ESM import
// 原因：sql.js 的 WASM 文件路径在打包后需要通过 require 解析
const initSqlJs = require('sql.js')
SQL = await initSqlJs()

// dayjs 月份是 0-indexed（0=1月, 11=12月），调用 API 时需 +1
window.api.getMonthlyStats(month.year(), month.month() + 1)
```

### 4. 组件注释（建议）

React 组件建议写简要说明：

```tsx
/**
 * 账单列表首页
 *
 * 功能：按日期分组展示账单、预算进度条、月份/分类/关键词筛选
 * 数据源：window.api.getBills() + window.api.getBudget()
 */
export default function Home() {
```

---

## 检查流程

1. **扫描目标文件** — 找到所有 `.ts` / `.tsx` 源文件（排除 `node_modules`、`dist`、`out`）
2. **逐函数检查** — 每个 `function` / `export function` / `async function` 检查是否有 JSDoc 或行内注释
3. **核心逻辑检查** — 检查复杂条件判断、数据处理、异常处理是否有说明性注释
4. **生成报告** — 输出缺失注释的位置和建议

---

## 输出格式

```
## 注释检查报告

### 文件：src/renderer/src/pages/Home.tsx

✅ 有注释：loadData、handleDelete、handleEdit、groupedBills 分组逻辑
⚠️  缺少注释：
  - 第 54 行 handleEditSuccess 函数：缺少功能说明
  - 第 82 行 budget useEffect：缺少对 getMonthlyStats 参数 month+1 的解释

### 汇总
- 检查文件：7 个
- 函数总数：42 个
- 注释完整：28 个 (67%)
- 缺少注释：14 个 (33%)
```

## 检查标准

| 级别 | 说明 |
|:--:|------|
| 🔴 必须 | 函数缺少任何形式的注释（JSDoc 或行内） |
| 🟡 建议 | 有注释但不够详细（只写了"做什么"没写"为什么"） |
| 🟢 合格 | 注释完整，意图清晰 |

## 运行方式

用户可以说：
- "检查注释" — 检查所有源文件
- "检查 Home.tsx 的注释" — 检查指定文件
- "检查这次改动的注释" — 只检查 git diff 中的文件
