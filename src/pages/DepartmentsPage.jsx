import React, { useState, useEffect, useCallback } from 'react'
import {
  Table, Button, Input, Modal, Form, Popconfirm,
  message, Space, Tooltip, Tag
} from 'antd'
import { PlusOutlined, SearchOutlined, EditOutlined, DeleteOutlined, ReloadOutlined } from '@ant-design/icons'
import { deptsApi } from '../api/services'
import { useAuth } from '../hooks/useAuth'

export default function DepartmentsPage() {
  const { isAdmin, isHR } = useAuth()
  const [depts,   setDepts]   = useState([])
  const [loading, setLoading] = useState(false)
  const [pagination, setPagination] = useState({ current: 1, pageSize: 10, total: 0 })
  const [search,  setSearch]  = useState('')
  const [modal,   setModal]   = useState({ open: false, mode: 'create', record: null })
  const [form]    = Form.useForm()

  const fetchDepts = useCallback(async (page = 1, pageSize = 10, q = search) => {
    setLoading(true)
    try {
      const res = await deptsApi.getAll({ page, pageSize, search: q || undefined })
      const d   = res.data.data
      setDepts(d.items || [])
      setPagination(p => ({ ...p, current: page, pageSize, total: d.totalCount || 0 }))
    } catch { message.error('Failed to load departments') }
    finally  { setLoading(false) }
  }, [search])

  useEffect(() => { fetchDepts() }, [])

  const openCreate = () => {
    form.resetFields()
    setModal({ open: true, mode: 'create', record: null })
  }

  const openEdit = (rec) => {
    form.setFieldsValue({ departmentCode: rec.departmentCode, departmentName: rec.departmentName, description: rec.description })
    setModal({ open: true, mode: 'edit', record: rec })
  }

  const handleSave = async (values) => {
    const payload = { ...values, departmentCode: values.departmentCode.toUpperCase() }
    try {
      if (modal.mode === 'create') {
        await deptsApi.create(payload)
        message.success('Department created')
      } else {
        await deptsApi.update(modal.record.id, { ...payload, id: modal.record.id })
        message.success('Department updated')
      }
      setModal({ open: false, mode: 'create', record: null })
      fetchDepts(pagination.current, pagination.pageSize)
    } catch (err) {
      const errs = err.response?.data?.errors
      message.error(Array.isArray(errs) ? errs[0] : 'Save failed')
    }
  }

  const handleDelete = async (id) => {
    try {
      await deptsApi.delete(id)
      message.success('Department deleted')
      fetchDepts(pagination.current, pagination.pageSize)
    } catch { message.error('Delete failed') }
  }

  const columns = [
    {
      title: 'Code', dataIndex: 'departmentCode', key: 'code', width: 130,
      render: v => <Tag color="green" style={{ fontWeight: 700, letterSpacing: 1 }}>{v}</Tag>
    },
    { title: 'Department Name', dataIndex: 'departmentName', key: 'name', render: v => <span style={{ fontWeight: 600 }}>{v}</span> },
    { title: 'Description', dataIndex: 'description', key: 'desc', render: v => <span style={{ color: 'var(--text-muted)' }}>{v || '—'}</span> },
    {
      title: 'Status', dataIndex: 'isDeleted', key: 'status', width: 100,
      render: v => <Tag color={v ? 'red' : 'green'}>{v ? 'Inactive' : 'Active'}</Tag>
    },
    {
      title: 'Created', dataIndex: 'createdAt', key: 'created', width: 130,
      render: v => new Date(v).toLocaleDateString()
    },
    {
      title: 'Actions', key: 'actions', width: 120,
      render: (_, r) => (
        <Space>
          {isHR && (
            <Tooltip title="Edit">
              <Button size="small" icon={<EditOutlined />} onClick={() => openEdit(r)} />
            </Tooltip>
          )}
          {isAdmin && (
            <Popconfirm title="Delete this department?" onConfirm={() => handleDelete(r.id)} okText="Yes" cancelText="No">
              <Tooltip title="Delete">
                <Button size="small" danger icon={<DeleteOutlined />} />
              </Tooltip>
            </Popconfirm>
          )}
        </Space>
      )
    },
  ]

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">Departments</div>
          <div className="page-subtitle">Manage organisational departments</div>
        </div>
        {isHR && (
          <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>Add Department</Button>
        )}
      </div>

      <div className="table-card">
        <div className="table-toolbar">
          <Input prefix={<SearchOutlined />} placeholder="Search departments..." style={{ width: 280 }}
            value={search} onChange={e => setSearch(e.target.value)}
            onPressEnter={() => fetchDepts(1, pagination.pageSize)} allowClear
            onClear={() => { setSearch(''); fetchDepts(1, pagination.pageSize, '') }} />
          <Button icon={<ReloadOutlined />} onClick={() => fetchDepts(pagination.current, pagination.pageSize)}>Refresh</Button>
        </div>

        <Table
          dataSource={depts} columns={columns} rowKey="id"
          loading={loading} size="middle"
          pagination={{
            ...pagination,
            showSizeChanger: true,
            showTotal: (t) => `Total ${t} departments`,
            onChange: (p, ps) => fetchDepts(p, ps),
          }}
          style={{ padding: '0 8px' }}
        />
      </div>

      <Modal
        title={modal.mode === 'create' ? 'Create Department' : 'Edit Department'}
        open={modal.open} onCancel={() => setModal({ open: false, mode: 'create', record: null })}
        onOk={() => form.submit()} okText="Save" width={480} destroyOnClose
      >
        <Form form={form} layout="vertical" onFinish={handleSave} style={{ marginTop: 16 }}>
          <Form.Item name="departmentCode" label="Department Code"
            rules={[{ required: true }, { pattern: /^[A-Z0-9\-]+$/i, message: 'Alphanumeric and hyphens only' }]}
            normalize={v => v.toUpperCase()}>
            <Input placeholder="e.g. HR-01" maxLength={20} />
          </Form.Item>
          <Form.Item name="departmentName" label="Department Name" rules={[{ required: true }]}>
            <Input placeholder="e.g. Human Resources" maxLength={100} />
          </Form.Item>
          <Form.Item name="description" label="Description">
            <Input.TextArea rows={3} placeholder="Optional description" maxLength={500} />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}
