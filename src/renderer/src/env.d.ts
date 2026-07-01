/// <reference types="vite/client" />

interface BillRecord {
  id: number
  amount: number
  type: 'expense' | 'income'
  category_id: number
  date: string
  note: string
  created_at: string
  category_name: string
  category_icon: string
  sub_category_name: string
}

interface Category {
  id: number
  name: string
  icon: string
  parent_id: number | null
  sort_order: number
  children?: Category[]
}

interface MonthlyStat {
  category_id: number
  category_name: string
  icon: string
  expense_total: number
  income_total: number
}

interface Budget {
  id: number
  year: number
  month: number
  amount: number
}

interface YearlyTrendItem {
  month_label: string
  expense_total: number
  income_total: number
}

interface Window {
  api: {
    // 账单
    addBill: (bill: { amount: number; type?: 'expense' | 'income'; categoryId: number; date: string; note?: string }) => Promise<number>
    updateBill: (bill: { id: number; amount: number; type?: 'expense' | 'income'; categoryId: number; date: string; note?: string }) => Promise<boolean>
    deleteBill: (id: number) => Promise<boolean>
    getBills: (filters?: { startDate?: string; endDate?: string; categoryId?: number; keyword?: string }) => Promise<BillRecord[]>
    getMonthlyStats: (year: number, month: number) => Promise<MonthlyStat[]>

    // 分类
    getCategories: () => Promise<Category[]>
    getCategoryChildren: (parentId: number) => Promise<Category[]>
    addCategory: (cat: { name: string; icon?: string; parentId?: number; sortOrder?: number }) => Promise<number>
    updateCategory: (cat: { id: number; name: string; icon?: string; sortOrder?: number }) => Promise<boolean>
    deleteCategory: (id: number) => Promise<boolean>

    // 预算
    getBudget: (year: number, month: number) => Promise<Budget | null>
    setBudget: (params: { year: number; month: number; amount: number }) => Promise<Budget>

    // 趋势
    getYearlyTrend: () => Promise<YearlyTrendItem[]>

    // 导出
    exportToExcel: (bills: BillRecord[]) => Promise<string>
  }
}
