import React, { useState, useEffect, useCallback } from 'react'
import {
  Table, Button, Input, Modal, Form, Select, DatePicker,
  InputNumber, Tag, Space, Popconfirm, message, Tooltip, Transfer
} from 'antd'
import {
  PlusOutlined, SearchOutlined, EditOutlined, DeleteOutlined,
  ApartmentOutlined, ReloadOutlined
} from '@ant-design/icons'
import dayjs from 'dayjs'
import { usersApi, rolesApi, deptsApi } from '../api/services'
import { useAuth } from '../hooks/useAuth'

const { Option } = Select

export default function UsersPage() {
  const { isAdmin, isHR } = useAuth()
  const [users,   setUsers]   = useState([])
  const [roles,   setRoles]   = useState([])
  const [depts,   setDepts]   = useState([])
  const [loading, setLoading] = useState(false)
  const [pagination, setPagination] = useState({ current: 1, pageSize: 10, total: 0 })
  const [search,  setSearch]  = useState('')
  const [modal,   setModal]   = useState({ open: false, mode: 'create', record: null })
  const [deptModal, setDeptModal] = useState({ open: false, user: null })
  const [form]    = Form.useForm()
  const [targetDepts, setTargetDepts] = useState([])
  const [primaryDept, setPrimaryDept] = useState(null)

  const fetchUsers = useCallback(async (page = 1, pageSize = 10, q = search) => {
    setLoading(true)
    try {
      const res = await usersApi.getAll({ page, pageSize, search: q || undefined })
      const d   = res.data.data
      setUsers(d.items || [])
      setPagination(p => ({ ...p, current: page, pageSize, total: d.totalCount || 0 }))
    } catch { message.error('Failed to load users') }
    finally  { setLoading(false) }
  }, [search])

  useEffect(() => {
    fetchUsers()
    rolesApi.getAll().then(r => setRoles(r.data.data || []))
    deptsApi.getAll({ pageSize: 100 }).then(r => setDepts(r.data.data?.items || []))
  }, [])

  const openCreate = () => {
    form.resetFields()
    setModal({ open: true, mode: 'create', record: null })
  }

  const openEdit = (rec) => {
    form.setFieldsValue({
      ...rec,
      dateOfBirth: rec.dateOfBirth ? dayjs(rec.dateOfBirth) : null,
      roleId: rec.userRoleId,
    })
    setModal({ open: true, mode: 'edit', record: rec })
  }

  const openDeptModal = (user) => {
    const current = (user.userDepartments || []).map(d => String(d.departmentId))
    const primary  = (user.userDepartments || []).find(d => d.isPrimary)?.departmentId
    setTargetDepts(current)
    setPrimaryDept(primary ? String(primary) : null)
    setDeptModal({ open: true, user })
  }

  const handleSave = async (values) => {
    try {
      const payload = {
        ...values,
        dateOfBirth: values.dateOfBirth?.format('YYYY-MM-DD'),
      }
      if (modal.mode === 'create') {
        payload.departmentIds = [parseInt(values.primaryDept)]
        payload.primaryDepartmentId = parseInt(values.primaryDept)
        delete payload.primaryDept
        await usersApi.create(payload)
        message.success('User created successfully')
      } else {
        const { password, username, primaryDept, departmentIds, ...updatePayload } = payload
        await usersApi.update(modal.record.id, updatePayload)
        message.success('User updated successfully')
      }
      setModal({ open: false, mode: 'create', record: null })
      fetchUsers(pagination.current, pagination.pageSize)
    } catch (err) {
      const errs = err.response?.data?.errors
      message.error(Array.isArray(errs) ? errs[0] : 'Save failed')
    }
  }

  const handleDelete = async (id) => {
    try {
      await usersApi.delete(id)
      message.success('User deleted')
      fetchUsers(pagination.current, pagination.pageSize)
    } catch { message.error('Delete failed') }
  }

  const handleAssignDepts = async () => {
    try {
      await usersApi.assignDepartments(deptModal.user.id, {
        departmentIds: targetDepts.map(Number),
        primaryDepartmentId: primaryDept ? Number(primaryDept) : null,
      })
      message.success('Departments assigned')
      setDeptModal({ open: false, user: null })
      fetchUsers(pagination.current, pagination.pageSize)
    } catch { message.error('Assignment failed') }
  }

  const columns = [
    {
      title: 'Name', key: 'name',
      render: (_, r) => (
        <div>
          <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{r.firstName} {r.lastName}</div>
          <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{r.email}</div>
        </div>
      )
    },
    { title: 'Username', dataIndex: 'username', key: 'username', render: v => <code style={{ background: '#f0f7f2', padding: '2px 6px', borderRadius: 4, fontSize: 12 }}>{v}</code> },
    {
      title: 'Role', key: 'role',
      render: (_, r) => {
        const name = r.roleName || ''
        const cls  = { Admin: 'role-admin', HR: 'role-hr', User: 'role-user' }
        return <span className={cls[name] || 'role-user'}>{name || '—'}</span>
      }
    },
    {
      title: 'Departments', key: 'depts',
      render: (_, r) => (
        <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
          {(r.userDepartments || []).map(d => (
            <Tag key={d.departmentId} color={d.isPrimary ? 'green' : 'default'} style={{ fontSize: 11 }}>
              {d.isPrimary ? '★ ' : ''}{d.departmentCode}
            </Tag>
          ))}
        </div>
      )
    },
    { title: 'Age', dataIndex: 'age', key: 'age', width: 70 },
    { title: 'Salary', dataIndex: 'salary', key: 'salary', render: v => `$${Number(v).toLocaleString()}` },
    {
      title: 'Actions', key: 'actions', width: 140,
      render: (_, r) => (
        <Space>
          {isHR && (
            <>
              <Tooltip title="Edit"><Button size="small" icon={<EditOutlined />} onClick={() => openEdit(r)} /></Tooltip>
              <Tooltip title="Assign Departments"><Button size="small" icon={<ApartmentOutlined />} onClick={() => openDeptModal(r)} /></Tooltip>
            </>
          )}
          {isAdmin && (
            <Popconfirm title="Delete this user?" onConfirm={() => handleDelete(r.id)} okText="Yes" cancelText="No">
              <Tooltip title="Delete"><Button size="small" danger icon={<DeleteOutlined />} /></Tooltip>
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
          <div className="page-title">Users</div>
          <div className="page-subtitle">Manage all HR system users</div>
        </div>
        {isHR && (
          <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>Add User</Button>
        )}
      </div>

      <div className="table-card">
        <div className="table-toolbar">
          <Input prefix={<SearchOutlined />} placeholder="Search users..." style={{ width: 280 }}
            value={search} onChange={e => setSearch(e.target.value)}
            onPressEnter={() => fetchUsers(1, pagination.pageSize)} allowClear
            onClear={() => { setSearch(''); fetchUsers(1, pagination.pageSize, '') }} />
          <Button icon={<ReloadOutlined />} onClick={() => fetchUsers(pagination.current, pagination.pageSize)}>Refresh</Button>
        </div>

        <Table
          dataSource={users} columns={columns} rowKey="id"
          loading={loading} size="middle"
          pagination={{
            ...pagination,
            showSizeChanger: true,
            showTotal: (t) => `Total ${t} users`,
            onChange: (p, ps) => fetchUsers(p, ps),
          }}
          style={{ padding: '0 8px' }}
        />
      </div>

      {/* CREATE / EDIT MODAL */}
      <Modal
        title={modal.mode === 'create' ? 'Create User' : 'Edit User'}
        open={modal.open} onCancel={() => setModal({ open: false, mode: 'create', record: null })}
        onOk={() => form.submit()} okText="Save" width={640} destroyOnClose
      >
        <Form form={form} layout="vertical" onFinish={handleSave} style={{ marginTop: 16 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0 16px' }}>
            <Form.Item name="firstName" label="First Name" rules={[{ required: true }]}>
              <Input />
            </Form.Item>
            <Form.Item name="lastName" label="Last Name" rules={[{ required: true }]}>
              <Input />
            </Form.Item>
            {modal.mode === 'create' && (
              <Form.Item name="username" label="Username" rules={[{ required: true }]}>
                <Input />
              </Form.Item>
            )}
            <Form.Item name="email" label="Email" rules={[{ required: true, type: 'email' }]}>
              <Input />
            </Form.Item>
            {modal.mode === 'create' && (
              <Form.Item name="password" label="Password" rules={[{ required: true, min: 6 }]}>
                <Input.Password />
              </Form.Item>
            )}
            <Form.Item name="nic" label="NIC">
              <Input />
            </Form.Item>
            <Form.Item name="tel" label="Phone">
              <Input />
            </Form.Item>
            <Form.Item name="dateOfBirth" label="Date of Birth" rules={[{ required: true }]}>
              <DatePicker style={{ width: '100%' }} disabledDate={d => d && d > dayjs().subtract(16, 'year')} />
            </Form.Item>
            <Form.Item name="salary" label="Salary" rules={[{ required: true }]}>
              <InputNumber style={{ width: '100%' }} min={0} formatter={v => `$ ${v}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')} />
            </Form.Item>
            <Form.Item name="roleId" label="Role" rules={[{ required: true }]}>
              <Select placeholder="Select role">
                {roles.map(r => <Option key={r.id} value={r.id}>{r.name}</Option>)}
              </Select>
            </Form.Item>
            {modal.mode === 'create' && (
              <Form.Item name="primaryDept" label="Department" rules={[{ required: true }]}>
                <Select placeholder="Select department">
                  {depts.map(d => <Option key={d.id} value={String(d.id)}>{d.departmentCode} — {d.departmentName}</Option>)}
                </Select>
              </Form.Item>
            )}
          </div>
        </Form>
      </Modal>

      {/* ASSIGN DEPARTMENTS MODAL */}
      <Modal
        title={`Assign Departments — ${deptModal.user?.firstName} ${deptModal.user?.lastName}`}
        open={deptModal.open} onCancel={() => setDeptModal({ open: false, user: null })}
        onOk={handleAssignDepts} okText="Save Assignments" width={680} destroyOnClose
      >
        <div style={{ marginBottom: 12, color: 'var(--text-muted)', fontSize: 13 }}>
          Move departments to the right to assign. Then select the primary department.
        </div>
        <Transfer
          dataSource={depts.map(d => ({ key: String(d.id), title: `${d.departmentCode} — ${d.departmentName}` }))}
          targetKeys={targetDepts}
          onChange={keys => { setTargetDepts(keys); if (!keys.includes(primaryDept)) setPrimaryDept(keys[0] || null) }}
          render={item => item.title}
          listStyle={{ width: '100%', height: 280 }}
          titles={['Available', 'Assigned']}
        />
        {targetDepts.length > 0 && (
          <Form.Item label="Primary Department" style={{ marginTop: 16, marginBottom: 0 }}>
            <Select value={primaryDept} onChange={setPrimaryDept} style={{ width: '100%' }}>
              {targetDepts.map(k => {
                const d = depts.find(x => String(x.id) === k)
                return d ? <Option key={k} value={k}>{d.departmentCode} — {d.departmentName}</Option> : null
              })}
            </Select>
          </Form.Item>
        )}
      </Modal>
    </div>
  )
}
