import React, { useState } from 'react'
import { Table, Button, DatePicker, Tag, Space, message, Card, Statistic, Row, Col } from 'antd'
import { SearchOutlined, CheckCircleOutlined, CloseCircleOutlined } from '@ant-design/icons'
import dayjs from 'dayjs'
import { reportsApi } from '../api/services'
import { useAuth } from '../hooks/useAuth'
import { Navigate } from 'react-router-dom'

const { RangePicker } = DatePicker

export default function ReportsPage() {
  const { isHR } = useAuth()
  if (!isHR) return <Navigate to="/dashboard" replace />

  const [data,    setData]    = useState([])
  const [loading, setLoading] = useState(false)
  const [pagination, setPagination] = useState({ current: 1, pageSize: 20, total: 0 })
  const [range,   setRange]   = useState([dayjs().subtract(7, 'day'), dayjs()])
  const [summary, setSummary] = useState({ total: 0, success: 0, failed: 0 })

  const fetchReport = async (page = 1, pageSize = 20, r = range) => {
    if (!r || !r[0] || !r[1]) { message.warning('Please select a date range'); return }
    setLoading(true)
    try {
      const res = await reportsApi.loginReport({
        fromDate: r[0].format('YYYY-MM-DD'),
        toDate:   r[1].format('YYYY-MM-DD'),
        page, pageSize,
      })
      const d = res.data.data
      setData(d.items || [])
      setPagination(p => ({ ...p, current: page, pageSize, total: d.totalCount || 0 }))
      const all     = d.items || []
      const success = all.filter(x => x.isSuccessful).length
      setSummary({ total: d.totalCount || all.length, success, failed: all.length - success })
    } catch { message.error('Failed to load report') }
    finally  { setLoading(false) }
  }

  const columns = [
    { title: '#', key: 'idx', width: 60, render: (_, __, i) => i + 1 },
    { title: 'Username', dataIndex: 'username', key: 'username', render: v => <strong>{v}</strong> },
    {
      title: 'Login Time', dataIndex: 'loginTime', key: 'time', width: 180,
      render: v => dayjs(v).format('DD/MM/YYYY HH:mm:ss')
    },
    { title: 'IP Address', dataIndex: 'iPAddress', key: 'ip', render: v => <code style={{ fontSize: 12 }}>{v}</code> },
    {
      title: 'Status', dataIndex: 'isSuccessful', key: 'status', width: 120,
      render: v => v
        ? <Tag icon={<CheckCircleOutlined />} color="success">Success</Tag>
        : <Tag icon={<CloseCircleOutlined />} color="error">Failed</Tag>
    },
    {
      title: 'Failure Reason', dataIndex: 'failureReason', key: 'reason',
      render: v => v ? <span style={{ color: '#dc2626', fontSize: 12 }}>{v}</span> : <span style={{ color: 'var(--text-muted)' }}>—</span>
    },
  ]

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">Login Reports</div>
          <div className="page-subtitle">View user login activity and audit trail</div>
        </div>
      </div>

      {/* FILTER BAR */}
      <div style={{ background: 'var(--surface)', borderRadius: 14, padding: '16px 20px', marginBottom: 16, border: '1px solid var(--border)', display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
        <RangePicker value={range} onChange={v => setRange(v)} style={{ width: 300 }} />
        <Button type="primary" icon={<SearchOutlined />} onClick={() => fetchReport(1, pagination.pageSize)} loading={loading}>
          Generate Report
        </Button>
      </div>

      {/* SUMMARY CARDS */}
      {summary.total > 0 && (
        <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
          <Col xs={24} sm={8}>
            <Card bordered={false} style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}>
              <Statistic title="Total Logins" value={summary.total} valueStyle={{ color: 'var(--primary)' }} />
            </Card>
          </Col>
          <Col xs={24} sm={8}>
            <Card bordered={false} style={{ background: '#f0fdf4', border: '1px solid #bbf7d0' }}>
              <Statistic title="Successful" value={summary.success} valueStyle={{ color: '#16a34a' }} prefix={<CheckCircleOutlined />} />
            </Card>
          </Col>
          <Col xs={24} sm={8}>
            <Card bordered={false} style={{ background: '#fef2f2', border: '1px solid #fecaca' }}>
              <Statistic title="Failed" value={summary.failed} valueStyle={{ color: '#dc2626' }} prefix={<CloseCircleOutlined />} />
            </Card>
          </Col>
        </Row>
      )}

      {/* TABLE */}
      <div className="table-card">
        <Table
          dataSource={data} columns={columns} rowKey="id"
          loading={loading} size="middle"
          pagination={{
            ...pagination,
            showSizeChanger: true,
            showTotal: t => `Total ${t} records`,
            onChange: (p, ps) => fetchReport(p, ps),
          }}
          style={{ padding: '0 8px' }}
          locale={{ emptyText: 'Select a date range and click Generate Report' }}
        />
      </div>
    </div>
  )
}
