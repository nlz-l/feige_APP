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

export default function App() {
  const [currentPage, setCurrentPage] = useState<PageKey>('home')
  const [refreshKey, setRefreshKey] = useState(0)

  const refresh = () => setRefreshKey(k => k + 1)

  const menuItems = [
    { key: 'home', icon: <UnorderedListOutlined />, label: '账单列表' },
    { key: 'add', icon: <PlusCircleOutlined />, label: '记一笔' },
    { key: 'stats', icon: <PieChartOutlined />, label: '统计分析' },
    { key: 'settings', icon: <SettingOutlined />, label: '设置' },
  ]

  const renderPage = () => {
    switch (currentPage) {
      case 'home':
        return <Home key={refreshKey} />
      case 'add':
        return <AddBill onSuccess={() => { refresh(); setCurrentPage('home') }} />
      case 'stats':
        return <Statistics key={refreshKey} />
      case 'settings':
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
