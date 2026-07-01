import { useState, useEffect } from 'react'
import { Card } from 'antd'
import BillForm from '../components/BillForm'

interface Props {
  onSuccess: () => void
}

export default function AddBill({ onSuccess }: Props) {
  const [categories, setCategories] = useState<Category[]>([])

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
