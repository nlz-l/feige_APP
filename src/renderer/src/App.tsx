import { useState } from 'react'
import { Layout, Menu } from 'antd'
import {
  UnorderedListOutlined,
  PlusCircleOutlined,
  PieChartOutlined,
  SettingOutlined,
} from '@ant-design/icons'
import Home from './pages/Home'
import AddBill from './pages/AddBill'
import Statistics from './pages/Statistics'
import Settings from './pages/Settings'

const { Sider, Content } = Layout

type PageKey = 'home' | 'add' | 'stats' | 'settings'

/**
 * 应用主组件
 *
 * 布局：左侧 180px 侧边栏 + 右侧内容区域
 * 页面切换：通过 currentPage 状态 + switch 语句实现（无需 React Router）
 *
 * refreshKey 机制：
 * 某些页面（如首页、统计页）需要在数据变更后重新加载数据，
 * 但切换页面时 React 可能复用组件实例。通过递增 refreshKey 并
 * 作为 key 传给组件，强制 React 销毁并重建组件，触发数据重新加载。
 * - Settings 页修改数据后 → 调用 refresh() 刷新所有页面
 * - AddBill 成功后 → 跳转到首页并刷新
 */
export default function App() {
  const [currentPage, setCurrentPage] = useState<PageKey>('home')
  const [refreshKey, setRefreshKey] = useState(0)

  /** 强制刷新：递增 key 值使相关组件重新挂载 */
  const refresh = () => setRefreshKey(k => k + 1)

  const menuItems = [
    { key: 'home', icon: <UnorderedListOutlined />, label: '账单列表' },
    { key: 'add', icon: <PlusCircleOutlined />, label: '记一笔' },
    { key: 'stats', icon: <PieChartOutlined />, label: '统计分析' },
    { key: 'settings', icon: <SettingOutlined />, label: '设置' },
  ]

  /**
   * 根据 currentPage 渲染对应页面
   *
   * key 参数的使用：
   * - Home 和 Statistics：使用 refreshKey，确保数据变更后组件重新挂载加载最新数据
   * - AddBill：不需要 key，但成功后自动跳转到首页
   * - Settings：不需要 key，修改数据后通过 onDataChange → refresh() 触发其他页面刷新
   */
  const renderPage = () => {
    switch (currentPage) {
      case 'home':
        return <Home key={refreshKey} />
      case 'add':
        // 记账成功后刷新数据并跳转到账单列表
        return <AddBill onSuccess={() => { refresh(); setCurrentPage('home') }} />
      case 'stats':
        return <Statistics key={refreshKey} />
      case 'settings':
        // 设置页修改分类/预算后通知其他页面刷新
        return <Settings onDataChange={refresh} />
      default:
        return <Home key={refreshKey} />
    }
  }

  return (
    <Layout style={{ height: '100vh' }}>
      <Sider
        width={180}
        style={{
          background: '#fff',
          borderRight: '1px solid #f0f0f0',
          paddingTop: 16,
        }}
      >
        <div
          style={{
            padding: '0 16px 16px',
            fontSize: 20,
            fontWeight: 700,
            color: '#1677ff',
            textAlign: 'center',
            letterSpacing: 2,
          }}
        >
          🕊️ 飞鸽记账
        </div>
        <Menu
          mode="inline"
          selectedKeys={[currentPage]}
          items={menuItems}
          onClick={({ key }) => setCurrentPage(key as PageKey)}
          style={{ borderInlineEnd: 'none' }}
        />
      </Sider>
      <Content style={{ padding: 24, overflow: 'auto', background: '#f5f5f5' }}>
        {renderPage()}
      </Content>
    </Layout>
  )
}
