import api from './axios'

// AUTH
export const authApi = {
  login: (data) => api.post('/auth/login', data),
}

// USERS
export const usersApi = {
  getAll:           (params) => api.get('/users', { params }),
  getById:          (id)     => api.get(`/users/${id}`),
  create:           (data)   => api.post('/users', data),
  update:           (id, data) => api.put(`/users/${id}`, data),
  delete:           (id)     => api.delete(`/users/${id}`),
  assignDepartments:(id, data) => api.put(`/users/${id}/departments`, data),
}

// DEPARTMENTS
export const deptsApi = {
  getAll:  (params) => api.get('/departments', { params }),
  getById: (id)     => api.get(`/departments/${id}`),
  create:  (data)   => api.post('/departments', data),
  update:  (id, data) => api.put(`/departments/${id}`, data),
  delete:  (id)     => api.delete(`/departments/${id}`),
}

// ROLES
export const rolesApi = {
  getAll: () => api.get('/roles'),
}

// REPORTS
export const reportsApi = {
  loginReport: (params) => api.get('/reports/user-logins', { params }),
}
