import { useState, useEffect } from 'react'
import { List, Tag, Typography, Empty, Spin, DatePicker, Select, Input, Progress } from 'antd'
import { DeleteOutlined, EditOutlined } from '@ant-design/icons'
import dayjs, { Dayjs } from 'dayjs'
import BillForm from '../components/BillForm'

const { Text } = Typography

/**
 * 账单列表首页
 *
 * 功能：
 * 1. 按日期分组展示所有账单（支出 + 收入），每日显示小计
 * 2. 顶部预算进度条（需在设置页设定月度预算）
 * 3. 筛选栏：月份选择 + 分类筛选 + 关键词搜索
 * 4. 每条账单支持编辑（弹出 BillForm 弹窗）和删除
 */
export default function Home() {
  const [bills, setBills] = useState<BillRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [categories, setCategories] = useState<Category[]>([])
  const [filterMonth, setFilterMonth] = useState<Dayjs>(dayjs())
  const [filterCategory, setFilterCategory] = useState<number | undefined>(undefined)
  const [filterKeyword, setFilterKeyword] = useState<string>('')
  const [editBill, setEditBill] = useState<BillRecord | null>(null)
  const [editOpen, setEditOpen] = useState(false)
  const [budget, setBudget] = useState<Budget | null>(null)
  const [monthlyExpenseTotal, setMonthlyExpenseTotal] = useState(0)

  /**
   * 加载账单数据和分类数据
   *
   * 同时发起两个 API 调用（Promise.all 并行请求，减少等待时间）：
   * - getBills：按月份 + 分类 + 关键词筛选账单
   * - getCategories：获取分类树用于筛选下拉框和编辑弹窗
   */
  const loadData = async () => {
    setLoading(true)
    const startDate = filterMonth.startOf('month').format('YYYY-MM-DD')
    const endDate = filterMonth.endOf('month').format('YYYY-MM-DD')

    const [billsData, catsData] = await Promise.all([
      window.api.getBills({ startDate, endDate, categoryId: filterCategory, keyword: filterKeyword || undefined }),
      window.api.getCategories(),
    ])
    setBills(billsData)
    setCategories(catsData)
    setLoading(false)
  }

  useEffect(() => {
    loadData()
  }, [filterMonth, filterCategory, filterKeyword])

  /**
   * 加载当月预算和支出汇总
   *
   * filterMonth.month() + 1：dayjs 月份从 0 开始（0=1月，11=12月），
   * 所以需要 +1 才能得到实际月份传递给后端 API。
   */
  useEffect(() => {
    const year = filterMonth.year()
    // dayjs 月份是 0-indexed（0=1月），传给后端需要 +1
    const month = filterMonth.month() + 1
    window.api.getBudget(year, month).then(setBudget)
    window.api.getMonthlyStats(year, month).then((stats) => {
      const total = stats.reduce((sum, s) => sum + s.expense_total, 0)
      setMonthlyExpenseTotal(total)
    })
  }, [filterMonth])

  /** 删除账单后重新加载列表 */
  const handleDelete = async (id: number) => {
    await window.api.deleteBill(id)
    loadData()
  }

  /** 打开编辑弹窗，将选中的账单数据传入 BillForm */
  const handleEdit = (bill: BillRecord) => {
    setEditBill(bill)
    setEditOpen(true)
  }

  /** 编辑保存成功后关闭弹窗并刷新列表 */
  const handleEditSuccess = () => {
    setEditOpen(false)
    setEditBill(null)
    loadData()
  }

  /**
   * 将账单按日期分组
   *
   * 逻辑：遍历账单数组，如果当前账单日期和上一条相同则追加到同一组，
   * 否则创建新的日期分组。同时累计每组的支出和收入总额，
   * 用于在日期头部显示当日小计。
   */
  const groupedBills: { date: string; items: BillRecord[]; expenseTotal: number; incomeTotal: number }[] = []
  bills.forEach((bill) => {
    const last = groupedBills[groupedBills.length - 1]
    if (last && last.date === bill.date) {
      last.items.push(bill)
      if (bill.type === 'income') {
        last.incomeTotal += bill.amount
      } else {
        last.expenseTotal += bill.amount
      }
    } else {
      const isIncome = bill.type === 'income'
      groupedBills.push({
        date: bill.date,
        items: [bill],
        expenseTotal: isIncome ? 0 : bill.amount,
        incomeTotal: isIncome ? bill.amount : 0,
      })
    }
  })

  // 构建分类筛选选项
  const categoryOptions = categories.map((c) => ({
    value: c.id,
    label: `${c.icon} ${c.name}`,
  }))

  return (
    <div>
      {budget && budget.amount > 0 ? (
        <div style={{ marginBottom: 16, padding: '12px 16px', background: '#fff', borderRadius: 8, border: '1px solid #f0f0f0' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
            <span style={{ fontSize: 14, fontWeight: 500 }}>
              {budget.month}月预算
            </span>
            <span>
              已花 <span style={{ color: '#ff4d4f', fontWeight: 600 }}>¥{monthlyExpenseTotal.toFixed(2)}</span>
              {' / '}
              预算 <span style={{ fontWeight: 600 }}>¥{budget.amount.toFixed(2)}</span>
            </span>
          </div>
          {/*
            预算进度条颜色逻辑：
            - 绿色（#52c41a）：消费低于预算的 80%，一切正常
            - 橙色（#faad14）：消费在预算的 80%-99% 之间，接近上限需要留意
            - 红色（#ff4d4f）：消费 ≥ 预算，已超支
            percent 参数用 Math.min 限制最大 100%，避免进度条溢出
          */}
          <Progress
            percent={Math.min(Math.round((monthlyExpenseTotal / budget.amount) * 100), 100)}
            strokeColor={
              monthlyExpenseTotal >= budget.amount
                ? '#ff4d4f'
                : monthlyExpenseTotal / budget.amount >= 0.8
                  ? '#faad14'
                  : '#52c41a'
            }
            status={monthlyExpenseTotal >= budget.amount ? 'exception' : 'normal'}
            showInfo
          />
        </div>
      ) : (
        <div style={{ marginBottom: 16, padding: '8px 16px', background: '#fafafa', borderRadius: 8, border: '1px solid #f0f0f0', textAlign: 'center' }}>
          <Text type="secondary">本月未设置预算，前往 </Text>
          <a onClick={() => {
            // 导航到设置页
            const menuItems = document.querySelectorAll('.ant-menu-item')
            if (menuItems[3]) (menuItems[3] as HTMLElement).click()
          }}>设置</a>
          <Text type="secondary"> 设定预算</Text>
        </div>
      )}

      <div style={{ marginBottom: 16, display: 'flex', gap: 12, alignItems: 'center' }}>
        <DatePicker
          picker="month"
          value={filterMonth}
          onChange={(d) => setFilterMonth(d || dayjs())}
          allowClear={false}
        />
        <Select
          placeholder="筛选分类"
          value={filterCategory}
          onChange={setFilterCategory}
          allowClear
          style={{ width: 180 }}
          options={categoryOptions}
        />
        <Input.Search
          placeholder="搜索备注、分类..."
          value={filterKeyword}
          onChange={(e) => setFilterKeyword(e.target.value)}
          onSearch={(val) => setFilterKeyword(val)}
          allowClear
          style={{ width: 220 }}
        />
      </div>

      {loading ? (
        <Spin size="large" style={{ display: 'block', marginTop: 100 }} />
      ) : groupedBills.length === 0 ? (
        <Empty description="暂无账单记录，快去记一笔吧！" style={{ marginTop: 100 }} />
      ) : (
        groupedBills.map((group) => (
          <div key={group.date}>
            <div className="bill-date-header">
              <span>
                {group.date} {dayjs(group.date).format('dddd')}
              </span>
              <span>
                {group.expenseTotal > 0 && (
                  <span style={{ color: '#ff4d4f', marginRight: 8 }}>
                    支出：¥{group.expenseTotal.toFixed(2)}
                  </span>
                )}
                {group.incomeTotal > 0 && (
                  <span style={{ color: '#52c41a' }}>
                    收入：¥{group.incomeTotal.toFixed(2)}
                  </span>
                )}
              </span>
            </div>
            <List
              dataSource={group.items}
              renderItem={(item) => (
                <div className="bill-list-item">
                  <span style={{ fontSize: 24, marginRight: 12 }}>
                    {item.category_icon}
                  </span>
                  <div style={{ flex: 1 }}>
                    <div>
                      <Tag color={item.type === 'income' ? 'green' : 'blue'}>
                        {item.category_name}
                      </Tag>
                      <span style={{ color: '#666', fontSize: 13 }}>
                        {item.sub_category_name}
                      </span>
                      <Tag
                        color={item.type === 'income' ? 'success' : 'error'}
                        style={{ marginLeft: 4, fontSize: 11 }}
                      >
                        {item.type === 'income' ? '收入' : '支出'}
                      </Tag>
                    </div>
                    {item.note && (
                      <Text type="secondary" style={{ fontSize: 12 }}>
                        {item.note}
                      </Text>
                    )}
                  </div>
                  <span
                    style={{
                      fontSize: 18,
                      fontWeight: 600,
                      color: item.type === 'income' ? '#52c41a' : '#ff4d4f',
                    }}
                  >
                    {item.type === 'income' ? '+' : '-'}¥{item.amount.toFixed(2)}
                  </span>
                  <div style={{ marginLeft: 12 }}>
                    <EditOutlined
                      style={{ cursor: 'pointer', marginRight: 8, color: '#999' }}
                      onClick={() => handleEdit(item)}
                    />
                    <DeleteOutlined
                      style={{ cursor: 'pointer', color: '#ff4d4f' }}
                      onClick={() => handleDelete(item.id)}
                    />
                  </div>
                </div>
              )}
            />
          </div>
        ))
      )}

      <BillForm
        open={editOpen}
        onClose={() => { setEditOpen(false); setEditBill(null) }}
        onSuccess={handleEditSuccess}
        editBill={editBill}
        categories={categories}
      />
    </div>
  )
}
