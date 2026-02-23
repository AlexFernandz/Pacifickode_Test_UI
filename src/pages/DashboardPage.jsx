import React, { useEffect, useState } from 'react'
import { Row, Col, Statistic, Typography } from 'antd'
import { TeamOutlined, ApartmentOutlined, SafetyOutlined, RiseOutlined } from '@ant-design/icons'
import { useAuth } from '../hooks/useAuth'
import { usersApi, deptsApi } from '../api/services'

const { Text } = Typography

function StatCard({ icon, label, value, bg }) {
  return (
    <div className="stat-card">
      <div className="stat-icon" style={{ background: bg }}>{icon}</div>
      <div>
        <div className="stat-val">{value ?? '—'}</div>
        <div className="stat-label">{label}</div>
      </div>
    </div>
  )
}

export default function DashboardPage() {
  const { user, role } = useAuth()
  const [stats, setStats] = useState({ users: null, depts: null })

  useEffect(() => {
    Promise.all([
      usersApi.getAll({ page: 1, pageSize: 1 }),
      deptsApi.getAll({ page: 1, pageSize: 1 }),
    ]).then(([u, d]) => setStats({
      users: u.data.data?.totalCount ?? 0,
      depts: d.data.data?.totalCount ?? 0,
    })).catch(() => {})
  }, [])

  const roleColor = { Admin: '#d97706', HR: '#4a7c59', User: '#7c3aed' }

  return (
    <div>
      {/* WELCOME BANNER */}
      <div className="welcome-banner">
        <div>
          <div style={{ color: 'rgba(255,255,255,0.6)', fontSize: 13, marginBottom: 6 }}>
            Welcome back 👋
          </div>
          <div style={{ color: '#fff', fontSize: 22, fontWeight: 800 }}>
            {user?.username}
          </div>
          <div style={{ color: 'rgba(255,255,255,0.65)', fontSize: 13, marginTop: 4 }}>
            Signed in as <span style={{ color: '#a8c97f', fontWeight: 600 }}>{role}</span>
          </div>
        </div>
        <div style={{
          background: 'rgba(255,255,255,0.08)', borderRadius: 16, padding: '16px 24px', textAlign: 'center'
        }}>
          <div style={{ color: 'rgba(255,255,255,0.5)', fontSize: 11, letterSpacing: 2, textTransform: 'uppercase' }}>
            Access Level
          </div>
          <div style={{ color: '#a8c97f', fontSize: 28, fontWeight: 800, marginTop: 4 }}>{role}</div>
        </div>
      </div>

      {/* STATS */}
      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={24} sm={12} md={6}>
          <StatCard icon={<TeamOutlined style={{ color: '#4a7c59' }} />}
            label="Total Users" value={stats.users} bg="#e8f5ec" />
        </Col>
        <Col xs={24} sm={12} md={6}>
          <StatCard icon={<ApartmentOutlined style={{ color: '#d97706' }} />}
            label="Departments" value={stats.depts} bg="#fff8e6" />
        </Col>
        <Col xs={24} sm={12} md={6}>
          <StatCard icon={<SafetyOutlined style={{ color: '#7c3aed' }} />}
            label="Roles" value={3} bg="#ede9fe" />
        </Col>
        <Col xs={24} sm={12} md={6}>
          <StatCard icon={<RiseOutlined style={{ color: '#0369a1' }} />}
            label="System Status" value="Active" bg="#e0f2fe" />
        </Col>
      </Row>

      {/* INFO */}
      <div style={{
        background: 'var(--surface)', borderRadius: 14, padding: 24,
        border: '1px solid var(--border)', boxShadow: 'var(--card-shadow)'
      }}>
        <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 16, color: 'var(--text-primary)' }}>
          Your Access Permissions
        </div>
        <Row gutter={[12, 12]}>
          {[
            { label: 'View Users',          ok: true },
            { label: 'Create / Edit Users', ok: role !== 'User' },
            { label: 'Delete Users',        ok: role === 'Admin' },
            { label: 'View Departments',    ok: true },
            { label: 'Manage Departments',  ok: role !== 'User' },
            { label: 'Delete Departments',  ok: role === 'Admin' },
            { label: 'Assign Departments',  ok: role !== 'User' },
            { label: 'View Reports',        ok: role !== 'User' },
          ].map(p => (
            <Col xs={24} sm={12} md={6} key={p.label}>
              <div style={{
                display: 'flex', alignItems: 'center', gap: 8,
                background: p.ok ? '#e8f5ec' : '#fef2f2',
                border: `1px solid ${p.ok ? '#b5d4b5' : '#fecaca'}`,
                borderRadius: 8, padding: '8px 12px', fontSize: 13
              }}>
                <span style={{ fontSize: 16 }}>{p.ok ? '✅' : '🔒'}</span>
                <span style={{ color: p.ok ? 'var(--primary-dark)' : '#991b1b' }}>{p.label}</span>
              </div>
            </Col>
          ))}
        </Row>
      </div>
    </div>
  )
}
