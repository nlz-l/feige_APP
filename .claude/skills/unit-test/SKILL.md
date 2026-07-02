---
name: unit-test
description: 单元测试 — 为飞鸽记账项目编写和运行自动化测试
---

# 单元测试技能

## 概述

为飞鸽记账 APP（Electron + React + TypeScript）编写和运行单元测试。

## 测试框架

本项目使用 **Vitest**（配合 Vite 生态，速度快、配置简单）。

### 安装

```bash
npm install -D vitest @testing-library/react @testing-library/jest-dom jsdom
```

### 配置

`vitest.config.ts`：
```ts
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: './src/test-setup.ts',
  },
})
```

`src/test-setup.ts`：
```ts
import '@testing-library/jest-dom'
```

`package.json` 的 scripts 增加：
```json
"test": "vitest run",
"test:watch": "vitest"
```

## 测试结构

```
src/renderer/src/
├── pages/
│   ├── Home.tsx
│   ├── Home.test.tsx       ← 测试文件放在组件旁边
│   ├── Statistics.tsx
│   └── Statistics.test.tsx
├── components/
│   ├── BillForm.tsx
│   └── BillForm.test.tsx
└── test-setup.ts
```

## 测试编写规范

### 1. 纯逻辑函数测试（最优先）

优先测试不依赖 DOM/Electron 的纯逻辑函数。

```ts
// 示例：分组函数测试
import { describe, it, expect } from 'vitest'

describe('账单分组', () => {
  it('按日期分组', () => {
    const bills = [
      { date: '2026-07-01', amount: 100, type: 'expense' },
      { date: '2026-07-01', amount: 200, type: 'expense' },
      { date: '2026-06-30', amount: 50, type: 'income' },
    ]
    // ... 调用分组函数，断言结果
  })
})
```

### 2. React 组件测试

```ts
import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

// Mock window.api
beforeEach(() => {
  ;(window as any).api = {
    getBills: vi.fn().mockResolvedValue([]),
    getCategories: vi.fn().mockResolvedValue([]),
    deleteBill: vi.fn().mockResolvedValue(true),
    // ... 其他 API mock
  }
})

describe('Home 页面', () => {
  it('显示空状态提示', async () => {
    render(<Home />)
    expect(await screen.findByText('暂无账单记录')).toBeInTheDocument()
  })

  it('点击删除按钮调用 API', async () => {
    // 模拟有一条账单
    ;(window as any).api.getBills.mockResolvedValue([{
      id: 1, amount: 100, type: 'expense',
      date: '2026-07-01', note: '',
      category_name: '餐饮饮食', category_icon: '🍽️',
      sub_category_name: '早午晚餐',
    }])
    render(<Home />)
    // 找到删除按钮并点击
    // 断言 deleteBill 被调用
  })
})
```

## 测试内容优先级

| 优先级 | 测试内容 | 难度 |
|:--:|------|:--:|
| 🥇 | 数据分组/计算逻辑 | ⭐ 简单 |
| 🥇 | 表单验证逻辑 | ⭐ 简单 |
| 🥈 | 组件渲染（有数据/无数据/加载中） | ⭐⭐ 中等 |
| 🥉 | 用户交互（点击、输入、提交） | ⭐⭐⭐ 较难 |
| 🥉 | IPC 通信集成测试 | ⭐⭐⭐ 较难 |

## 运行命令

```bash
npm test              # 运行一次
npm run test:watch    # 持续监听，改代码自动重测
npm test -- --coverage # 带覆盖率报告
```

## 注意事项

1. **mock window.api**：所有组件都通过 `window.api` 与后端通信，测试时必须 mock
2. **避免测试 Electron 主进程**：主进程依赖 `app.getPath()` 等 Electron API，目前不适合单元测试
3. **优先测试渲染层逻辑**：页面状态切换、数据转换、条件渲染等
4. **使用 userEvent 而非 fireEvent**：`@testing-library/user-event` 模拟的操作更接近真实用户行为
