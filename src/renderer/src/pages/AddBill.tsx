import { useState, useEffect } from 'react'
import { Card } from 'antd'
import BillForm from '../components/BillForm'

interface Props {
  onSuccess: () => void
}

/**
 * 记一笔页面
 *
 * 独立的全屏记账页面（区别于首页的弹窗编辑模式）。
 * 使用 BillForm 组件的内联模式（showClose={false}），
 * 表单直接渲染在页面卡片内而非弹出模态框。
 * 记账成功后调用 onSuccess 回调，由 App.tsx 自动跳转到账单列表页。
 */
export default function AddBill({ onSuccess }: Props) {
  const [categories, setCategories] = useState<Category[]>([])

  // 页面加载时获取分类数据传给 BillForm
  useEffect(() => {
    window.api.getCategories().then(setCategories)
  }, [])

  return (
    <Card
      title="记一笔"
      style={{ maxWidth: 600, margin: '0 auto' }}
    >
      <BillForm
        open={true}
        onClose={() => {}}
        onSuccess={onSuccess}
        categories={categories}
        showClose={false}
      />
    </Card>
  )
}
