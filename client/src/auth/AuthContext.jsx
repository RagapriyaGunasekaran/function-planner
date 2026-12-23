import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { api } from '../api'

const AuthContext = createContext(null)
const KEY = 'planner-token'

const readToken = () => {
  try {
    return localStorage.getItem(KEY)
  } catch {
    return null
  }
}

const saveToken = (value) => {
  try {
    if (value) localStorage.setItem(KEY, value)
    else localStorage.removeItem(KEY)
  } catch {
    /* storage can be blocked, so the session just won't persist */
  }
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(readToken)
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(Boolean(readToken()))

  useEffect(() => {
    if (!token) {
      setLoading(false)
      return
    }
    let cancelled = false
    api('/auth/me', { token })
      .then((data) => {
        if (!cancelled) setUser(data.user)
      })
      .catch(() => {
        if (!cancelled) {
          saveToken(null)
          setToken(null)
          setUser(null)
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [token])

  const authenticate = useCallback(async (path, body) => {
    const data = await api(path, { method: 'POST', body })
    saveToken(data.token)
    setToken(data.token)
    setUser(data.user)
    return data.user
  }, [])

  const login = (email, password) => authenticate('/auth/login', { email, password })
  const register = (form) => authenticate('/auth/register', form)

  const logout = () => {
    saveToken(null)
    setToken(null)
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{ user, token, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)