/**
 * 账单数据处理工具函数
 *
 * 这些纯函数不依赖 React、Electron 或任何外部状态，
 * 输入数据 → 返回结果，非常容易进行单元测试。
 */

/** 按日期分组的账单组 */
export interface BillGroup {
  date: string
  items: BillRecord[]
  expenseTotal: number
  incomeTotal: number
}

/**
 * 将账单按日期分组
 *
 * 遍历账单数组（假设已按日期排序），相同日期的账单归入同一组，
 * 同时累计每组的支出和收入总额，用于在日期头部显示当日小计。
 *
 * @param bills - 已按日期排序的账单数组
 * @returns 分组后的账单组数组
 */
export function groupBillsByDate(bills: BillRecord[]): BillGroup[] {
  const grouped: BillGroup[] = []

  bills.forEach((bill) => {
    const last = grouped[grouped.length - 1]
    if (last && last.date === bill.date) {
      // 同一天：追加到当前组
      last.items.push(bill)
      if (bill.type === 'income') {
        last.incomeTotal += bill.amount
      } else {
        last.expenseTotal += bill.amount
      }
    } else {
      // 新日期：创建新组
      const isIncome = bill.type === 'income'
      grouped.push({
        date: bill.date,
        items: [bill],
        expenseTotal: isIncome ? 0 : bill.amount,
        incomeTotal: isIncome ? bill.amount : 0,
      })
    }
  })

  return grouped
}

/**
 * 计算月度支出和收入总额
 *
 * @param stats - getMonthlyStats 返回的月度统计数据
 * @returns { expenseTotal, incomeTotal }
 */
export function calculateMonthlyTotals(stats: MonthlyStat[]): {
  expenseTotal: number
  incomeTotal: number
} {
  const expenseTotal = stats.reduce((sum, s) => sum + s.expense_total, 0)
  const incomeTotal = stats.reduce((sum, s) => sum + s.income_total, 0)
  return { expenseTotal, incomeTotal }
}

/**
 * 计算预算使用百分比
 *
 * @param expense - 已支出金额
 * @param budget - 预算金额
 * @returns 百分比（0-100），超出预算时返回 100
 */
export function getBudgetPercent(expense: number, budget: number): number {
  if (budget <= 0) return 0
  return Math.min(Math.round((expense / budget) * 100), 100)
}

/**
 * 根据预算使用百分比返回对应的进度条颜色
 *
 * - 绿色（#52c41a）：低于 80%，一切正常
 * - 橙色（#faad14）：80%-99%，接近上限需要注意
 * - 红色（#ff4d4f）：≥ 100%，已超支
 */
export function getBudgetColor(percent: number): string {
  if (percent >= 100) return '#ff4d4f'
  if (percent >= 80) return '#faad14'
  return '#52c41a'
}
