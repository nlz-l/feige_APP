import { useState, useEffect } from 'react'
import {
  Modal,
  Form,
  InputNumber,
  DatePicker,
  Input,
  Select,
  Button,
  Segmented,
  message,
} from 'antd'
import dayjs from 'dayjs'

interface Props {
  open: boolean
  onClose: () => void
  onSuccess: () => void
  categories: Category[]
  editBill?: BillRecord | null
  showClose?: boolean
}

/**
 * 记账表单组件（可复用）
 *
 * 支持两种使用模式：
 * 1. 模态框模式（showClose=true，默认）— 用于首页编辑账单时弹出
 * 2. 内联模式（showClose=false）— 用于记一笔页面直接渲染在卡片内
 *
 * 表单字段：类型切换（支出/收入）、金额、一级分类、二级分类、日期、备注
 * 编辑模式：传入 editBill 自动回填表单数据
 */
export default function BillForm({ open, onClose, onSuccess, categories, editBill, showClose = true }: Props) {
  const [form] = Form.useForm()
  // 当前选中一级分类的 ID，用于联动二级分类下拉框
  const [selectedParentId, setSelectedParentId] = useState<number | undefined>(undefined)
  // 当前一级分类下的二级分类列表
  const [subCategories, setSubCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(false)
  const [billType, setBillType] = useState<'expense' | 'income'>('expense')

  /**
   * 编辑模式 vs 新建模式的表单初始化
   *
   * 编辑模式：根据 editBill 的 category_id 反查其所属的一级分类
   * 和二级分类列表，然后回填所有表单字段。
   * 新建模式：清空所有字段，重置为默认值。
   */
  useEffect(() => {
    if (editBill) {
      // 找到编辑账单的分类所属父级
      const parent = categories.find((c) =>
        c.children?.some((child) => child.id === editBill.category_id)
      )
      setSelectedParentId(parent?.id)
      setBillType(editBill.type || 'expense')
      form.setFieldsValue({
        amount: editBill.amount,
        type: editBill.type || 'expense',
        parentCategoryId: parent?.id,
        categoryId: editBill.category_id,
        date: dayjs(editBill.date),
        note: editBill.note,
      })
    } else {
      form.resetFields()
      setSelectedParentId(undefined)
      setSubCategories([])
      setBillType('expense')
      form.setFieldValue('type', 'expense')
    }
  }, [editBill, categories, form])

  /**
   * 一级分类切换时的联动逻辑
   *
   * 用户选择新的一级分类后：
   * 1. 清空已选的二级分类（因为不同一级分类下的二级分类不同）
   * 2. 更新二级分类下拉框的选项
   */
  const handleParentChange = (value: number) => {
    setSelectedParentId(value)
    // 清空已选的二级分类
    form.setFieldValue('categoryId', undefined)
    const parent = categories.find((c) => c.id === value)
    setSubCategories(parent?.children || [])
  }

  /**
   * 表单提交
   *
   * 根据 editBill 判断是新增还是编辑：
   * - 有 editBill → updateBill
   * - 无 editBill → addBill
   * 日期格式化为 'YYYY-MM-DD' 字符串（与后端 SQLite 的 TEXT 类型兼容）
   */
  const handleSubmit = async () => {
    try {
      const values = await form.validateFields()
      setLoading(true)

      const data = {
        amount: values.amount,
        type: billType,
        categoryId: values.categoryId,
        date: values.date.format('YYYY-MM-DD'),
        note: values.note || '',
      }

      if (editBill) {
        await window.api.updateBill({ ...data, id: editBill.id })
        message.success('账单更新成功！')
      } else {
        await window.api.addBill(data)
        message.success(billType === 'expense' ? '支出记录成功！' : '收入记录成功！')
      }

      form.resetFields()
      onSuccess()
    } catch (e: any) {
      if (e?.message) {
        message.error(e.message)
      }
    } finally {
      setLoading(false)
    }
  }

  const parentOptions = categories.map((c) => ({
    value: c.id,
    label: `${c.icon} ${c.name}`,
  }))

  const subOptions = subCategories.map((c) => ({
    value: c.id,
    label: `${c.icon} ${c.name}`,
  }))

  // 根据收支类型切换主题色：支出=红色，收入=绿色
  // 按钮背景、输入框边框、确认按钮都使用此颜色
  const isExpense = billType === 'expense'
  const accentColor = isExpense ? '#ff4d4f' : '#52c41a'

  const content = (
    <Form form={form} layout="vertical" initialValues={{ date: dayjs(), type: 'expense' }}>
      <Form.Item style={{ marginBottom: 16 }}>
        <Segmented
          value={billType}
          onChange={(val) => setBillType(val as 'expense' | 'income')}
          options={[
            { label: '💰 支出', value: 'expense' },
            { label: '💵 收入', value: 'income' },
          ]}
          block
          size="large"
          style={{
            backgroundColor: isExpense ? '#fff1f0' : '#f6ffed',
          }}
        />
      </Form.Item>

      <Form.Item
        name="amount"
        label={isExpense ? '支出金额（元）' : '收入金额（元）'}
        rules={[
          { required: true, message: '请输入金额' },
          { type: 'number', min: 0.01, message: '金额必须大于 0' },
        ]}
      >
        <InputNumber
          style={{ width: '100%', borderColor: accentColor }}
          placeholder={isExpense ? '请输入支出金额' : '请输入收入金额'}
          precision={2}
          prefix="¥"
          size="large"
          autoFocus
        />
      </Form.Item>

      <Form.Item
        name="parentCategoryId"
        label="一级分类"
        rules={[{ required: true, message: '请选择一级分类' }]}
      >
        <Select
          options={parentOptions}
          placeholder="选择一级分类"
          onChange={handleParentChange}
          size="large"
        />
      </Form.Item>

      <Form.Item
        name="categoryId"
        label="二级分类"
        rules={[{ required: true, message: '请选择二级分类' }]}
      >
        <Select
          options={subOptions}
          placeholder={selectedParentId ? '选择二级分类' : '请先选择一级分类'}
          disabled={!selectedParentId}
          size="large"
        />
      </Form.Item>

      <Form.Item name="date" label="日期">
        <DatePicker style={{ width: '100%' }} size="large" />
      </Form.Item>

      <Form.Item name="note" label="备注">
        <Input.TextArea
          placeholder="可选：添加备注信息"
          maxLength={200}
          showCount
          rows={2}
        />
      </Form.Item>
    </Form>
  )

  if (showClose === false) {
    return (
      <div>
        {content}
        <Button
          type="primary"
          size="large"
          block
          onClick={handleSubmit}
          loading={loading}
          style={{ backgroundColor: accentColor, borderColor: accentColor }}
        >
          {isExpense ? '确认支出' : '确认收入'}
        </Button>
      </div>
    )
  }

  return (
    <Modal
      title={editBill ? '编辑账单' : '记一笔'}
      open={open}
      onCancel={onClose}
      onOk={handleSubmit}
      confirmLoading={loading}
      okText={editBill ? '保存' : (isExpense ? '确认支出' : '确认收入')}
      cancelText="取消"
      destroyOnClose
      okButtonProps={{ style: { backgroundColor: accentColor, borderColor: accentColor } }}
    >
      {content}
    </Modal>
  )
}
