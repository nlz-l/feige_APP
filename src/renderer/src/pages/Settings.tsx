import { useState, useEffect } from 'react'
import {
  Card,
  Tree,
  Button,
  Modal,
  Input,
  InputNumber,
  DatePicker,
  Popconfirm,
  Space,
  message,
  Typography,
} from 'antd'
import {
  PlusOutlined,
  EditOutlined,
  DeleteOutlined,
  ExportOutlined,
} from '@ant-design/icons'
import type { DataNode } from 'antd/es/tree'
import dayjs from 'dayjs'

const { Text } = Typography

interface Props {
  onDataChange: () => void
}

/**
 * 设置页面
 *
 * 功能：
 * 1. 月度预算：选择月份 + 输入金额 + 保存（每月的预算独立存储）
 * 2. 分类管理：树形展示所有分类，支持一级/二级分类的增删改
 * 3. 数据导出：将所有账单导出为 .xlsx 文件并触发下载
 */
export default function Settings({ onDataChange }: Props) {
  const [categories, setCategories] = useState<Category[]>([])
  const [treeData, setTreeData] = useState<DataNode[]>([])
  const [modalOpen, setModalOpen] = useState(false)
  const [modalTitle, setModalTitle] = useState('')
  const [inputName, setInputName] = useState('')
  const [inputIcon, setInputIcon] = useState('📌')
  const [editId, setEditId] = useState<number | null>(null)
  const [parentId, setParentId] = useState<number | null>(null)
  // 预算
  const [budgetMonth, setBudgetMonth] = useState(dayjs())
  const [budgetAmount, setBudgetAmount] = useState<number | null>(null)
  const [budgetLoading, setBudgetLoading] = useState(false)

  /**
   * 加载分类数据并构建 Ant Design Tree 组件所需的数据结构
   *
   * 后端返回的 categories 是嵌套的（每个一级分类下有 children 数组），
   * 这里将每个分类的 id 编码为 key（"parent-{id}" 或 "child-{id}"），
   * 供 renderTreeTitle 解析使用。
   */
  const loadCategories = async () => {
    const cats = await window.api.getCategories()
    setCategories(cats)
    const tree = cats.map((c) => ({
      key: `parent-${c.id}`,
      title: `${c.icon} ${c.name}`,
      icon: null,
      children: (c.children || []).map((child) => ({
        key: `child-${child.id}`,
        title: `${child.icon} ${child.name}`,
        icon: null,
        isLeaf: true,
      })),
    }))
    setTreeData(tree)
  }

  useEffect(() => {
    loadCategories()
  }, [])

  /**
   * 加载选中月份的已有预算
   *
   * budgetMonth.month() + 1：dayjs 月份从 0 开始（0=1月），需要 +1 传给后端
   */
  useEffect(() => {
    const year = budgetMonth.year()
    // dayjs 月份是 0-indexed（0=1月），传给后端需要 +1
    const month = budgetMonth.month() + 1
    window.api.getBudget(year, month).then((b) => {
      setBudgetAmount(b ? b.amount : null)
    })
  }, [budgetMonth])

  /** 保存预算（创建新预算或覆盖已有预算） */
  const handleSaveBudget = async () => {
    if (budgetAmount == null || budgetAmount <= 0) {
      message.warning('请输入有效的预算金额')
      return
    }
    setBudgetLoading(true)
    try {
      await window.api.setBudget({
        year: budgetMonth.year(),
        // dayjs 月份是 0-indexed，需要 +1
        month: budgetMonth.month() + 1,
        amount: budgetAmount,
      })
      message.success('预算保存成功！')
    } catch (e: any) {
      message.error(e.message || '保存失败')
    } finally {
      setBudgetLoading(false)
    }
  }

  /** 添加一级分类：打开编辑弹窗，不设置 parentId */
  const handleAddParent = () => {
    setModalTitle('添加一级分类')
    setEditId(null)
    setParentId(null)
    setInputName('')
    setInputIcon('📌')
    setModalOpen(true)
  }

  /** 添加二级分类：打开编辑弹窗，绑定到指定的一级分类下 */
  const handleAddChild = (parentId: number) => {
    setModalTitle('添加二级分类')
    setEditId(null)
    setParentId(parentId)
    setInputName('')
    setInputIcon('📌')
    setModalOpen(true)
  }

  /** 编辑分类：打开弹窗并预填现有名称和图标 */
  const handleEdit = (id: number, name: string, icon: string) => {
    setModalTitle('编辑分类')
    setEditId(id)
    setParentId(null)
    setInputName(name)
    setInputIcon(icon)
    setModalOpen(true)
  }

  /**
   * 删除分类
   *
   * 后端有两道保护：
   * 1. 分类下有账单记录 → 拒绝删除
   * 2. 分类下有子分类 → 拒绝删除（需先删子分类）
   * 这些错误信息会通过 catch 捕获并展示给用户。
   */
  const handleDelete = async (id: number) => {
    try {
      await window.api.deleteCategory(id)
      message.success('删除成功')
      loadCategories()
      onDataChange()
    } catch (e: any) {
      message.error(e.message || '删除失败')
    }
  }

  /**
   * 保存分类（新增或编辑）
   *
   * 通过 editId 判断模式：
   * - editId 有值 → 编辑已有分类，调用 updateCategory
   * - editId 为 null → 新建分类，调用 addCategory
   */
  const handleSave = async () => {
    if (!inputName.trim()) {
      message.warning('请输入分类名称')
      return
    }
    try {
      if (editId) {
        // 编辑模式：更新已有分类
        await window.api.updateCategory({
          id: editId,
          name: inputName.trim(),
          icon: inputIcon,
        })
        message.success('更新成功')
      } else {
        // 新建模式：添加新分类
        await window.api.addCategory({
          name: inputName.trim(),
          icon: inputIcon,
          parentId: parentId || undefined,
        })
        message.success('添加成功')
      }
      setModalOpen(false)
      loadCategories()
      onDataChange()
    } catch (e: any) {
      message.error(e.message || '操作失败')
    }
  }

  /**
   * 导出所有账单为 Excel 文件
   *
   * 流程：
   * 1. 获取全部账单 → 2. 主进程用 xlsx 库生成 .xlsx 文件
   * → 3. 返回 base64 编码的二进制数据
   * → 4. 前端解码 base64 → 5. 创建 Blob 对象 → 6. 触发浏览器下载
   *
   * 文件命名格式：飞鸽记账_导出_2026-07-02.xlsx
   */
  const handleExport = async () => {
    const hide = message.loading('正在导出...', 0)
    try {
      const bills = await window.api.getBills()
      const base64 = await window.api.exportToExcel(bills)

      // 将 base64 字符串解码为二进制数据（Uint8Array）
      const byteCharacters = atob(base64)
      const byteNumbers = new Array(byteCharacters.length)
      for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i)
      }
      const byteArray = new Uint8Array(byteNumbers)
      // 创建 Excel 类型的 Blob 对象
      const blob = new Blob([byteArray], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      })

      // 创建虚拟链接触发下载，下载完成后释放内存
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `飞鸽记账_导出_${dayjs().format('YYYY-MM-DD')}.xlsx`
      a.click()
      URL.revokeObjectURL(url)
      hide()
      message.success('导出成功！')
    } catch (e: any) {
      hide()
      message.error(e.message || '导出失败')
    }
  }

  const renderTreeTitle = (node: DataNode) => {
    const key = node.key as string
    const isParent = key.startsWith('parent-')
    const id = Number(key.split('-')[1])

    if (isParent) {
      return (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            width: '100%',
            paddingRight: 8,
          }}
        >
          <span>{node.title as string}</span>
          <Space size="small">
            <PlusOutlined
              style={{ color: '#1677ff', fontSize: 12 }}
              onClick={(e) => {
                e.stopPropagation()
                handleAddChild(id)
              }}
            />
          </Space>
        </div>
      )
    }

    return (
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          width: '100%',
          paddingRight: 8,
        }}
      >
        <span>{node.title as string}</span>
        <Space size="small">
          <EditOutlined
            style={{ color: '#999', fontSize: 12 }}
            onClick={(e) => {
              e.stopPropagation()
              const name = (node.title as string).replace(/^.\s*/, '')
              const icon = (node.title as string).charAt(0)
              handleEdit(id, name, icon)
            }}
          />
          <Popconfirm
            title="确定删除此分类？"
            onConfirm={(e) => {
              e?.stopPropagation()
              handleDelete(id)
            }}
            onCancel={(e) => e?.stopPropagation()}
          >
            <DeleteOutlined
              style={{ color: '#ff4d4f', fontSize: 12 }}
              onClick={(e) => e.stopPropagation()}
            />
          </Popconfirm>
        </Space>
      </div>
    )
  }

  return (
    <div style={{ maxWidth: 600, margin: '0 auto' }}>
      <Card title="月度预算" style={{ marginBottom: 16 }}>
        <Text type="secondary" style={{ display: 'block', marginBottom: 12 }}>
          设定每月支出上限，在首页查看消费进度，控制开销。
        </Text>
        <Space>
          <DatePicker
            picker="month"
            value={budgetMonth}
            onChange={(d) => setBudgetMonth(d || dayjs())}
            allowClear={false}
          />
          <InputNumber
            value={budgetAmount}
            onChange={(val) => setBudgetAmount(val)}
            placeholder="预算金额"
            precision={2}
            prefix="¥"
            min={0}
            style={{ width: 200 }}
          />
          <Button
            type="primary"
            onClick={handleSaveBudget}
            loading={budgetLoading}
          >
            保存预算
          </Button>
        </Space>
      </Card>

      <Card
        title="分类管理"
        extra={
          <Button type="primary" icon={<PlusOutlined />} onClick={handleAddParent}>
            添加一级分类
          </Button>
        }
        style={{ marginBottom: 16 }}
      >
        <Tree
          treeData={treeData}
          defaultExpandAll
          blockNode
          titleRender={renderTreeTitle}
        />
      </Card>

      <Card title="数据导出">
        <Text type="secondary" style={{ display: 'block', marginBottom: 12 }}>
          将所有账单数据导出为 Excel 文件（.xlsx），方便在 Excel 或 WPS 中查看。
        </Text>
        <Button
          type="primary"
          icon={<ExportOutlined />}
          onClick={handleExport}
        >
          导出 Excel
        </Button>
      </Card>

      <Modal
        title={modalTitle}
        open={modalOpen}
        onOk={handleSave}
        onCancel={() => setModalOpen(false)}
        okText="保存"
        cancelText="取消"
      >
        <div style={{ marginBottom: 12 }}>
          <Text type="secondary">图标（emoji）</Text>
          <Input
            value={inputIcon}
            onChange={(e) => setInputIcon(e.target.value)}
            maxLength={2}
            style={{ marginTop: 4 }}
          />
        </div>
        <div>
          <Text type="secondary">分类名称</Text>
          <Input
            value={inputName}
            onChange={(e) => setInputName(e.target.value)}
            placeholder="请输入分类名称"
            maxLength={20}
            style={{ marginTop: 4 }}
          />
        </div>
      </Modal>
    </div>
  )
}
