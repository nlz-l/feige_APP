import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import Home from './Home'

describe('Home 页面', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  // ============================================================
  // 渲染状态测试
  // ============================================================
  describe('加载状态', () => {
    it('初始渲染时显示加载中', () => {
      // 让 getBills 永不 resolve，保持 loading 状态
      ;(window as any).api.getBills.mockReturnValue(new Promise(() => {}))
      ;(window as any).api.getCategories.mockReturnValue(new Promise(() => {}))

      render(<Home />)

      // Spin 组件使用 aria-label="loading" 或 class
      expect(document.querySelector('.ant-spin')).toBeTruthy()
    })
  })

  describe('空数据状态', () => {
    it('没有账单时显示空状态提示', async () => {
      render(<Home />)

      await waitFor(() => {
        expect(screen.getByText('暂无账单记录，快去记一笔吧！')).toBeTruthy()
      })
    })
  })

  describe('有账单数据', () => {
    it('显示按日期分组的账单', async () => {
      // Mock 有数据的场景
      ;(window as any).api.getBills.mockResolvedValue([
        {
          id: 1,
          amount: 25.5,
          type: 'expense',
          category_id: 1,
          date: '2026-07-01',
          note: '午饭',
          created_at: '2026-07-01 12:00:00',
          category_name: '餐饮饮食',
          category_icon: '🍽️',
          sub_category_name: '早午晚餐',
        },
      ])
      ;(window as any).api.getCategories.mockResolvedValue([
        {
          id: 1,
          name: '餐饮饮食',
          icon: '🍽️',
          parent_id: null,
          sort_order: 0,
          children: [{ id: 2, name: '早午晚餐', icon: '📌', parent_id: 1, sort_order: 0 }],
        },
      ])

      render(<Home />)

      await waitFor(() => {
        // 账单日期标题包含日期（格式如 "2026-07-01 星期三"）
        expect(screen.getByText(/2026-07-01/)).toBeTruthy()
      })

      // 分类名称
      expect(screen.getByText('餐饮饮食')).toBeTruthy()
      // 子分类名称
      expect(screen.getByText('早午晚餐')).toBeTruthy()
      // 金额（支出显示 -¥）
      expect(screen.getByText('-¥25.50')).toBeTruthy()
    })

    it('收入类型显示绿色 +¥ 前缀', async () => {
      ;(window as any).api.getBills.mockResolvedValue([
        {
          id: 1,
          amount: 5000,
          type: 'income',
          category_id: 1,
          date: '2026-07-01',
          note: '工资',
          created_at: '2026-07-01 09:00:00',
          category_name: '金融服务',
          category_icon: '💰',
          sub_category_name: '工资',
        },
      ])

      render(<Home />)

      await waitFor(() => {
        // 收入显示 +¥
        expect(screen.getByText('+¥5000.00')).toBeTruthy()
        // 收入标签
        expect(screen.getByText('收入')).toBeTruthy()
      })
    })
  })

  // ============================================================
  // 预算显示测试
  // ============================================================
  describe('预算进度条', () => {
    it('有预算时显示进度条', async () => {
      ;(window as any).api.getBudget.mockResolvedValue({
        id: 1,
        year: 2026,
        month: 7,
        amount: 5000,
      })
      ;(window as any).api.getMonthlyStats.mockResolvedValue([
        {
          category_id: 1,
          category_name: '餐饮饮食',
          icon: '🍽️',
          expense_total: 2000,
          income_total: 0,
        },
      ])

      render(<Home />)

      await waitFor(() => {
        // 预算信息应显示
        expect(screen.getByText('7月预算')).toBeTruthy()
        // 已花金额
        expect(screen.getByText('¥2000.00')).toBeTruthy()
        // 预算金额
        expect(screen.getByText('¥5000.00')).toBeTruthy()
      })
    })

    it('没有预算时显示提示信息', async () => {
      ;(window as any).api.getBudget.mockResolvedValue(null)

      render(<Home />)

      await waitFor(() => {
        expect(screen.getByText('设定预算')).toBeTruthy()
      })
    })
  })

  // ============================================================
  // 筛选控件
  // ============================================================
  describe('筛选栏', () => {
    it('显示月份选择器和分类筛选', async () => {
      render(<Home />)

      await waitFor(() => {
        // 月份选择器
        expect(document.querySelector('.ant-picker')).toBeTruthy()
        // 分类下拉
        expect(document.querySelector('.ant-select')).toBeTruthy()
        // 搜索框
        expect(document.querySelector('.ant-input-search')).toBeTruthy()
      })
    })
  })
})
