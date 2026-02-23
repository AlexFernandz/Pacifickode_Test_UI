import axios from 'axios'
import { store } from '../app/store'
import { logout } from '../features/authSlice'

const api = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
})

api.interceptors.request.use(cfg => {
  const token = store.getState().auth.token
  if (token) cfg.headers.Authorization = `Bearer ${token}`
  return cfg
})

api.interceptors.response.use(
  r => r,
  err => {
    if (err.response?.status === 401) store.dispatch(logout())
    return Promise.reject(err)
  }
)

export default api
