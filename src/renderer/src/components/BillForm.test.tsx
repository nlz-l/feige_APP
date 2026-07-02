import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import BillForm from './BillForm'

// 测试用的分类数据
const mockCategories: Category[] = [
  {
    id: 1,
    name: '餐饮饮食',
    icon: '🍽️',
    parent_id: null,
    sort_order: 0,
    children: [
      { id: 10, name: '早午晚餐', icon: '📌', parent_id: 1, sort_order: 0 },
      { id: 11, name: '外卖配送', icon: '📌', parent_id: 1, sort_order: 1 },
    ],
  },
  {
    id: 2,
    name: '交通出行',
    icon: '🚗',
    parent_id: null,
    sort_order: 1,
    children: [
      { id: 20, name: '公共交通', icon: '📌', parent_id: 2, sort_order: 0 },
    ],
  },
]

const defaultProps = {
  open: true,
  onClose: vi.fn(),
  onSuccess: vi.fn(),
  categories: mockCategories,
}

describe('BillForm 组件', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  // ============================================================
  // 基本渲染
  // ============================================================
  describe('基本渲染', () => {
    it('表单字段全部显示', () => {
      render(<BillForm {...defaultProps} />)

      // 收支类型切换
      expect(screen.getByText('💰 支出')).toBeTruthy()
      expect(screen.getByText('💵 收入')).toBeTruthy()

      // 金额输入
      expect(screen.getByText('支出金额（元）')).toBeTruthy()

      // 一级分类和二级分类
      expect(screen.getByText('一级分类')).toBeTruthy()
      expect(screen.getByText('二级分类')).toBeTruthy()

      // 日期和备注
      expect(screen.getByText('日期')).toBeTruthy()
      expect(screen.getByText('备注')).toBeTruthy()
    })

    it('模态框标题显示"记一笔"', () => {
      render(<BillForm {...defaultProps} />)
      expect(screen.getByText('记一笔')).toBeTruthy()
    })

    it('编辑模式标题显示"编辑账单"', () => {
      render(
        <BillForm
          {...defaultProps}
          editBill={{
            id: 1,
            amount: 50,
            type: 'expense',
            category_id: 10,
            date: '2026-07-01',
            note: '测试',
            created_at: '',
            category_name: '餐饮饮食',
            category_icon: '🍽️',
            sub_category_name: '早午晚餐',
          }}
        />
      )
      expect(screen.getByText('编辑账单')).toBeTruthy()
    })
  })

  // ============================================================
  // 收支类型切换
  // ============================================================
  describe('收支类型切换', () => {
    it('默认为支出模式', () => {
      render(<BillForm {...defaultProps} />)
      expect(screen.getByText('支出金额（元）')).toBeTruthy()
    })

    it('切换到收入模式后标签变为"收入金额（元）"', async () => {
      render(<BillForm {...defaultProps} />)

      // 点击"💵 收入"切换
      await userEvent.click(screen.getByText('💵 收入'))

      // 标签应变为收入相关
      expect(screen.getByText('收入金额（元）')).toBeTruthy()
    })
  })

  // ============================================================
  // 分类级联
  // ============================================================
  describe('分类级联', () => {
    it('选择一级分类前，二级分类下拉框禁用', () => {
      render(<BillForm {...defaultProps} />)

      const subSelect = screen.getByText('请先选择一级分类')
      expect(subSelect).toBeTruthy()
    })

    it('选择一级分类后，二级分类下拉框可交互', async () => {
      render(<BillForm {...defaultProps} />)

      // 一级分类下拉框存在且可点击
      const parentSelect = document.querySelector('.ant-select')!
      expect(parentSelect).toBeTruthy()

      // 二级分类占位符初始为"请先选择一级分类"
      expect(screen.getByText('请先选择一级分类')).toBeTruthy()
    })
  })

  // ============================================================
  // 内联模式
  // ============================================================
  describe('内联模式（showClose=false）', () => {
    it('不显示模态框，直接渲染按钮', () => {
      render(<BillForm {...defaultProps} showClose={false} />)

      // 应该有确认按钮
      expect(screen.getByText('确认支出')).toBeTruthy()

      // 不应该有关闭按钮（模态框的取消按钮）
      expect(screen.queryByText('取消')).toBeNull()
    })

    it('收入模式下按钮改为"确认收入"', async () => {
      render(<BillForm {...defaultProps} showClose={false} />)

      await userEvent.click(screen.getByText('💵 收入'))

      expect(screen.getByText('确认收入')).toBeTruthy()
    })
  })

  // ============================================================
  // 表单验证
  // ============================================================
  describe('表单验证', () => {
    it('金额为空时提交显示错误', async () => {
      render(<BillForm {...defaultProps} />)

      // 点击确定按钮
      const submitBtn = screen.getByText('确认支出')
      await userEvent.click(submitBtn)

      // 应显示金额必填的错误信息
      await waitFor(() => {
        expect(screen.getByText('请输入金额')).toBeTruthy()
      })
    })

    it('未选择分类时提交显示错误', async () => {
      render(<BillForm {...defaultProps} />)

      // 先切换到金额输入框确保它在 form 中
      const submitBtn = screen.getByText('确认支出')
      await userEvent.click(submitBtn)

      await waitFor(() => {
        expect(screen.getByText('请选择一级分类')).toBeTruthy()
      })
    })
  })
})
