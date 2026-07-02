import { contextBridge, ipcRenderer } from 'electron'

/**
 * 通过 contextBridge 安全地向渲染进程（React 页面）暴露 API
 *
 * 为什么需要 preload 脚本？
 * Electron 出于安全考虑，禁止渲染进程直接访问 Node.js 或 Electron API。
 * 所有与数据库、文件系统的通信必须通过 IPC（进程间通信）桥接。
 * contextBridge 只暴露我们定义的 api 对象，页面无法访问其他 Node.js 功能。
 *
 * 如果 contextIsolated 未启用（降级场景），直接挂到 window.api 上。
 */
const api = {
  // 账单操作
  addBill: (bill: { amount: number; type?: 'expense' | 'income'; categoryId: number; date: string; note?: string }) =>
    ipcRenderer.invoke('bill:add', bill),
  updateBill: (bill: { id: number; amount: number; type?: 'expense' | 'income'; categoryId: number; date: string; note?: string }) =>
    ipcRenderer.invoke('bill:update', bill),
  deleteBill: (id: number) =>
    ipcRenderer.invoke('bill:delete', id),
  getBills: (filters?: { startDate?: string; endDate?: string; categoryId?: number; keyword?: string }) =>
    ipcRenderer.invoke('bill:getAll', filters),
  getMonthlyStats: (year: number, month: number) =>
    ipcRenderer.invoke('bill:getMonthlyStats', year, month),

  // 分类操作
  getCategories: () =>
    ipcRenderer.invoke('category:getAll'),
  getCategoryChildren: (parentId: number) =>
    ipcRenderer.invoke('category:getChildren', parentId),
  addCategory: (cat: { name: string; icon?: string; parentId?: number; sortOrder?: number }) =>
    ipcRenderer.invoke('category:add', cat),
  updateCategory: (cat: { id: number; name: string; icon?: string; sortOrder?: number }) =>
    ipcRenderer.invoke('category:update', cat),
  deleteCategory: (id: number) =>
    ipcRenderer.invoke('category:delete', id),

  // 预算
  getBudget: (year: number, month: number) =>
    ipcRenderer.invoke('budget:get', year, month),
  setBudget: (params: { year: number; month: number; amount: number }) =>
    ipcRenderer.invoke('budget:set', params),

  // 趋势
  getYearlyTrend: () =>
    ipcRenderer.invoke('bill:getYearlyTrend'),

  // 导出
  exportToExcel: (bills: any[]) =>
    ipcRenderer.invoke('export:toExcel', bills),
}

if (process.contextIsolated) {
  contextBridge.exposeInMainWorld('api', api)
} else {
  // @ts-ignore
  window.api = api
}
