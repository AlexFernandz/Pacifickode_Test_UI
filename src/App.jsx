import React from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { ConfigProvider } from 'antd'
import { useAuth } from './hooks/useAuth'
import MainLayout from './components/layout/MainLayout'
import LoginPage      from './pages/LoginPage'
import DashboardPage  from './pages/DashboardPage'
import UsersPage      from './pages/UsersPage'
import DepartmentsPage from './pages/DepartmentsPage'
import ReportsPage    from './pages/ReportsPage'

const theme = {
  token: {
    colorPrimary: '#4a7c59',
    borderRadius: 8,
    fontFamily: "'DM Sans', -apple-system, sans-serif",
  },
}

function PrivateRoute({ children }) {
  const { isAuthenticated } = useAuth()
  return isAuthenticated ? children : <Navigate to="/login" replace />
}

export default function App() {
  return (
    <ConfigProvider theme={theme}>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/" element={<PrivateRoute><MainLayout /></PrivateRoute>}>
            <Route index element={<Navigate to="/dashboard" replace />} />
            <Route path="dashboard"   element={<DashboardPage />} />
            <Route path="users"       element={<UsersPage />} />
            <Route path="departments" element={<DepartmentsPage />} />
            <Route path="reports"     element={<ReportsPage />} />
          </Route>
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
    </ConfigProvider>
  )
}
