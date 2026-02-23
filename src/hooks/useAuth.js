import { useSelector, useDispatch } from 'react-redux'
import { selectUser, selectToken, logout } from '../features/authSlice'

export function useAuth() {
  const dispatch = useDispatch()
  const user  = useSelector(selectUser)
  const token = useSelector(selectToken)
  return {
    user, token,
    isAuthenticated: !!token,
    role: user?.role || '',
    isAdmin: user?.role === 'Admin',
    isHR:    user?.role === 'HR' || user?.role === 'Admin',
    logout:  () => dispatch(logout()),
  }
}
