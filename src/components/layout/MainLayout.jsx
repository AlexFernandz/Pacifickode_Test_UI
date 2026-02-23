import React, { useState } from 'react'
import { Layout, Menu, Avatar, Dropdown, Button, Typography } from 'antd'
import { Outlet, useNavigate, useLocation } from 'react-router-dom'
import {
  DashboardOutlined, TeamOutlined, ApartmentOutlined,
  BarChartOutlined, LogoutOutlined, UserOutlined, MenuFoldOutlined, MenuUnfoldOutlined
} from '@ant-design/icons'
import { useAuth } from '../../hooks/useAuth'

const { Sider, Header, Content } = Layout
const { Text } = Typography

export default function MainLayout() {
  const [collapsed, setCollapsed] = useState(false)
  const { user, role, logout } = useAuth()
  const navigate  = useNavigate()
  const location  = useLocation()

  const selected  = '/' + location.pathname.split('/')[1]

  const menuItems = [
    { key: '/dashboard',   icon: <DashboardOutlined />,  label: 'Dashboard' },
    { key: '/users',       icon: <TeamOutlined />,        label: 'Users' },
    { key: '/departments', icon: <ApartmentOutlined />,   label: 'Departments' },
    { key: '/reports',     icon: <BarChartOutlined />,    label: 'Reports' },
  ]

  const roleColor = { Admin: '#d97706', HR: '#4a7c59', User: '#7c3aed' }
  const roleClass = { Admin: 'role-admin', HR: 'role-hr', User: 'role-user' }

  const userMenu = {
    items: [
      { key: 'logout', icon: <LogoutOutlined />, label: 'Sign Out', danger: true },
    ],
    onClick: ({ key }) => { if (key === 'logout') logout() },
  }

  return (
    <Layout className="tn-layout">
      <Sider className="tn-sider" width={220} collapsed={collapsed} collapsedWidth={64}>
        <div className="tn-logo">
          <div className="tn-logo-icon">PK</div>
          {!collapsed && (
            <div>
              <div className="tn-logo-text">PacificKode</div>
              <div className="tn-logo-sub">HR — Asanga Fernando</div>
            </div>
          )}
        </div>

        <Menu
          mode="inline"
          selectedKeys={[selected]}
          items={menuItems}
          onClick={({ key }) => navigate(key)}
        />

        {!collapsed && (
          <div style={{ position: 'absolute', bottom: 20, left: 10, right: 10 }}>
            <div style={{
              background: 'rgba(127,176,105,0.08)', border: '1px solid rgba(127,176,105,0.15)',
              borderRadius: 10, padding: '10px 12px', display: 'flex', alignItems: 'center', gap: 8
            }}>
              <div style={{ width: 8, height: 8, borderRadius: '50%', background: roleColor[role] || '#8fad8f' }} />
              <div>
                <div style={{ color: '#e8f5ec', fontSize: 12, fontWeight: 600 }}>{user?.username}</div>
                <div style={{ color: '#8fad8f', fontSize: 11 }}>{role} Access</div>
              </div>
            </div>
          </div>
        )}
      </Sider>

      <Layout>
        <Header className="tn-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <Button type="text" icon={collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
              onClick={() => setCollapsed(!collapsed)} />
            <Text strong style={{ color: 'var(--text-primary)', fontSize: 15 }}>
              {menuItems.find(m => m.key === selected)?.label || 'Dashboard'}
            </Text>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span className={roleClass[role] || 'role-user'}>{role}</span>
            <Dropdown menu={userMenu} placement="bottomRight">
              <Avatar style={{ background: 'var(--primary)', cursor: 'pointer', fontWeight: 700 }} icon={<UserOutlined />} />
            </Dropdown>
          </div>
        </Header>

        <Content className="tn-content">
          <Outlet />
        </Content>
      </Layout>
    </Layout>
  )
}
