import { describe, it, expect } from 'vitest'
import { groupBillsByDate, calculateMonthlyTotals, getBudgetPercent, getBudgetColor } from '../billing'

// 构造测试用的 BillRecord 工厂函数
function makeBill(overrides: Partial<BillRecord> = {}): BillRecord {
  return {
    id: 1,
    amount: 100,
    type: 'expense',
    category_id: 1,
    date: '2026-07-01',
    note: '',
    created_at: '2026-07-01 10:00:00',
    category_name: '餐饮饮食',
    category_icon: '🍽️',
    sub_category_name: '早午晚餐',
    ...overrides,
  }
}

// ============================================================
// groupBillsByDate — 账单分组
// ============================================================
describe('groupBillsByDate', () => {
  it('空数组返回空结果', () => {
    expect(groupBillsByDate([])).toEqual([])
  })

  it('单条账单返回一个分组', () => {
    const bills = [makeBill({ date: '2026-07-01', amount: 50, type: 'expense' })]
    const result = groupBillsByDate(bills)

    expect(result).toHaveLength(1)
    expect(result[0].date).toBe('2026-07-01')
    expect(result[0].expenseTotal).toBe(50)
    expect(result[0].incomeTotal).toBe(0)
  })

  it('同一天的多条账单合并到同一组', () => {
    const bills = [
      makeBill({ id: 1, date: '2026-07-01', amount: 30, type: 'expense' }),
      makeBill({ id: 2, date: '2026-07-01', amount: 20, type: 'expense' }),
    ]
    const result = groupBillsByDate(bills)

    expect(result).toHaveLength(1)
    expect(result[0].items).toHaveLength(2)
    expect(result[0].expenseTotal).toBe(50)
  })

  it('不同日期的账单分到不同组', () => {
    const bills = [
      makeBill({ id: 1, date: '2026-07-01', amount: 30, type: 'expense' }),
      makeBill({ id: 2, date: '2026-06-30', amount: 50, type: 'expense' }),
    ]
    const result = groupBillsByDate(bills)

    expect(result).toHaveLength(2)
    expect(result[0].date).toBe('2026-07-01')
    expect(result[1].date).toBe('2026-06-30')
  })

  it('支出和收入的分组总额分别计算', () => {
    const bills = [
      makeBill({ id: 1, date: '2026-07-01', amount: 100, type: 'expense' }),
      makeBill({ id: 2, date: '2026-07-01', amount: 200, type: 'income' }),
      makeBill({ id: 3, date: '2026-07-01', amount: 50, type: 'expense' }),
    ]
    const result = groupBillsByDate(bills)

    expect(result).toHaveLength(1)
    expect(result[0].expenseTotal).toBe(150)
    expect(result[0].incomeTotal).toBe(200)
  })

  it('三天各有账单，分成三组', () => {
    const bills = [
      makeBill({ id: 1, date: '2026-07-03', amount: 10, type: 'expense' }),
      makeBill({ id: 2, date: '2026-07-02', amount: 20, type: 'expense' }),
      makeBill({ id: 3, date: '2026-07-01', amount: 30, type: 'expense' }),
    ]
    const result = groupBillsByDate(bills)

    expect(result).toHaveLength(3)
    expect(result[0].expenseTotal).toBe(10)
    expect(result[1].expenseTotal).toBe(20)
    expect(result[2].expenseTotal).toBe(30)
  })
})

// ============================================================
// calculateMonthlyTotals — 月度汇总计算
// ============================================================
describe('calculateMonthlyTotals', () => {
  const makeStat = (expense: number, income: number): MonthlyStat => ({
    category_id: 1,
    category_name: '测试分类',
    icon: '📌',
    expense_total: expense,
    income_total: income,
  })

  it('空数组返回 0', () => {
    const { expenseTotal, incomeTotal } = calculateMonthlyTotals([])
    expect(expenseTotal).toBe(0)
    expect(incomeTotal).toBe(0)
  })

  it('正确汇总多个分类的支出和收入', () => {
    const stats = [
      makeStat(100, 50),
      makeStat(200, 30),
      makeStat(50, 20),
    ]
    const { expenseTotal, incomeTotal } = calculateMonthlyTotals(stats)
    expect(expenseTotal).toBe(350)
    expect(incomeTotal).toBe(100)
  })

  it('只有支出没有收入时，收入为 0', () => {
    const stats = [makeStat(100, 0), makeStat(200, 0)]
    const { expenseTotal, incomeTotal } = calculateMonthlyTotals(stats)
    expect(expenseTotal).toBe(300)
    expect(incomeTotal).toBe(0)
  })
})

// ============================================================
// getBudgetPercent — 预算百分比
// ============================================================
describe('getBudgetPercent', () => {
  it('预算 5000，支出 2000 → 40%', () => {
    expect(getBudgetPercent(2000, 5000)).toBe(40)
  })

  it('预算 5000，支出 5000 → 100%', () => {
    expect(getBudgetPercent(5000, 5000)).toBe(100)
  })

  it('预算 5000，支出 8000（超支） → 最多 100%', () => {
    expect(getBudgetPercent(8000, 5000)).toBe(100)
  })

  it('预算为 0 时返回 0，不报错', () => {
    expect(getBudgetPercent(100, 0)).toBe(0)
  })
})

// ============================================================
// getBudgetColor — 预算颜色
// ============================================================
describe('getBudgetColor', () => {
  it('低于 80% → 绿色', () => {
    expect(getBudgetColor(50)).toBe('#52c41a')
    expect(getBudgetColor(79)).toBe('#52c41a')
  })

  it('80%-99% → 橙色', () => {
    expect(getBudgetColor(80)).toBe('#faad14')
    expect(getBudgetColor(99)).toBe('#faad14')
  })

  it('≥ 100%（超支）→ 红色', () => {
    expect(getBudgetColor(100)).toBe('#ff4d4f')
    expect(getBudgetColor(150)).toBe('#ff4d4f')
  })
})
