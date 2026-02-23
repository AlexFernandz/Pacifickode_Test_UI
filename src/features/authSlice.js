import { createSlice } from '@reduxjs/toolkit'

const TOKEN_KEY = 'pk_token'
const USER_KEY  = 'pk_user'

const saved = (() => {
  try {
    const t = localStorage.getItem(TOKEN_KEY)
    const u = JSON.parse(localStorage.getItem(USER_KEY) || 'null')
    return t && u ? { token: t, user: u } : null
  } catch { return null }
})()

const authSlice = createSlice({
  name: 'auth',
  initialState: {
    token: saved?.token || null,
    user:  saved?.user  || null,
  },
  reducers: {
    setCredentials(state, { payload }) {
      state.token = payload.token
      state.user  = payload.user
      localStorage.setItem(TOKEN_KEY, payload.token)
      localStorage.setItem(USER_KEY,  JSON.stringify(payload.user))
    },
    logout(state) {
      state.token = null
      state.user  = null
      localStorage.removeItem(TOKEN_KEY)
      localStorage.removeItem(USER_KEY)
    },
  },
})

export const { setCredentials, logout } = authSlice.actions
export default authSlice.reducer
export const selectToken = s => s.auth.token
export const selectUser  = s => s.auth.user
