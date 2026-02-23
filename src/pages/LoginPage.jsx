import React, { useState } from 'react'
import { Form, Input, Button, Alert } from 'antd'
import { LockOutlined, UserOutlined } from '@ant-design/icons'
import { useNavigate } from 'react-router-dom'
import { useDispatch } from 'react-redux'
import { setCredentials } from '../features/authSlice'
import { authApi } from '../api/services'

export default function LoginPage() {
  const [loading, setLoading] = useState(false)
  const [error,   setError]   = useState('')
  const dispatch  = useDispatch()
  const navigate  = useNavigate()

  const onFinish = async (values) => {
    setLoading(true); setError('')
    try {
      const res  = await authApi.login(values)
      const data = res.data.data
      dispatch(setCredentials({
        token: data.token,
        user:  { userId: data.userId, username: data.username, email: data.email, role: data.role }
      }))
      navigate('/dashboard')
    } catch (err) {
      setError(err.response?.data?.errors?.[0] || 'Login failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="login-page">
      {/* LEFT PANEL */}
      <div className="login-left">
        <div className="login-left-content">
          <div className="login-brand">PacificKode Solutions</div>
          <h1 className="login-headline">
            Human<br /><span>Resources</span><br />Management
          </h1>
          <p className="login-sub">
            A unified platform to manage employees, departments,
            and organisational structure with role-based access control.
          </p>
          <div className="login-features">
            {['Role-based access control (Admin / HR / User)',
              'Full employee & department CRUD',
              'Login activity reports',
              'Department assignment management'].map(f => (
              <div className="login-feature" key={f}>
                <div className="login-feature-dot" />
                {f}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* RIGHT PANEL */}
      <div className="login-right">
        <div className="login-form-wrap">
          <div className="login-form-title">Welcome back</div>
          <div className="login-form-sub">Sign in to your HR account</div>

          {error && <Alert message={error} type="error" showIcon style={{ marginBottom: 20 }} />}

          <Form layout="vertical" onFinish={onFinish} autoComplete="off">
            <Form.Item name="username" label="Username"
              rules={[{ required: true, message: 'Username is required' }]}>
              <Input prefix={<UserOutlined />} placeholder="Enter username" size="large" />
            </Form.Item>

            <Form.Item name="password" label="Password"
              rules={[{ required: true, message: 'Password is required' }]}>
              <Input.Password prefix={<LockOutlined />} placeholder="Enter password" size="large" />
            </Form.Item>

            <Form.Item style={{ marginTop: 8 }}>
              <Button type="primary" htmlType="submit" size="large"
                loading={loading} block style={{ height: 48, fontSize: 15, fontWeight: 600 }}>
                Sign In
              </Button>
            </Form.Item>
          </Form>

          <div style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: 12, marginTop: 24 }}>
            PacificKode HR System — Test by Asanga Fernando
          </div>
        </div>
      </div>
    </div>
  )
}
