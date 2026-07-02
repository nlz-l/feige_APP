import '@testing-library/jest-dom'

// ============================================================
// jsdom 环境补丁
// ============================================================

// Ant Design 依赖 matchMedia 做响应式布局，jsdom 默认不支持
// 此处模拟一个始终返回 false（非移动端）的 matchMedia
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  }),
})

// ============================================================
// 全局 Mock：window.api
//
// Electron 的 IPC 通信在测试环境中不可用，
// 需要在每个测试开始前 mock 所有 window.api 方法。
// 默认返回空数据/成功状态，具体测试用例可以通过
// vi.mocked(window.api.xxx).mockResolvedValue(...) 覆盖。
// ============================================================

beforeEach(() => {
  ;(window as any).api = {
    // 账单
    addBill: vi.fn().mockResolvedValue(1),
    updateBill: vi.fn().mockResolvedValue(true),
    deleteBill: vi.fn().mockResolvedValue(true),
    getBills: vi.fn().mockResolvedValue([]),
    getMonthlyStats: vi.fn().mockResolvedValue([]),

    // 分类
    getCategories: vi.fn().mockResolvedValue([]),
    getCategoryChildren: vi.fn().mockResolvedValue([]),
    addCategory: vi.fn().mockResolvedValue(1),
    updateCategory: vi.fn().mockResolvedValue(true),
    deleteCategory: vi.fn().mockResolvedValue(true),

    // 预算
    getBudget: vi.fn().mockResolvedValue(null),
    setBudget: vi.fn().mockResolvedValue({ id: 1, year: 2026, month: 7, amount: 5000 }),

    // 趋势
    getYearlyTrend: vi.fn().mockResolvedValue([]),

    // 导出
    exportToExcel: vi.fn().mockResolvedValue(''),
  }
})
