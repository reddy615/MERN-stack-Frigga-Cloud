import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'
import api, { AUTH_TOKEN_KEY } from '../services/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true

    async function verifyStoredToken() {
      const token = localStorage.getItem(AUTH_TOKEN_KEY)

      if (!token) {
        if (active) {
          setLoading(false)
        }
        return
      }

      try {
        const response = await api.get('/auth/me')

        if (active) {
          setUser(response.data.user)
        }
      } catch {
        localStorage.removeItem(AUTH_TOKEN_KEY)

        if (active) {
          setUser(null)
        }
      } finally {
        if (active) {
          setLoading(false)
        }
      }
    }

    verifyStoredToken()

    return () => {
      active = false
    }
  }, [])

  const register = useCallback(async ({ name, email, password }) => {
    const response = await api.post('/auth/register', {
      name,
      email,
      password,
    })

    return response.data.user
  }, [])

  const login = useCallback(async ({ email, password }) => {
    const response = await api.post('/auth/login', {
      email,
      password,
    })

    localStorage.setItem(AUTH_TOKEN_KEY, response.data.token)
    setUser(response.data.user)
    return response.data.user
  }, [])

  const logout = useCallback(() => {
    localStorage.removeItem(AUTH_TOKEN_KEY)
    setUser(null)
  }, [])

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      loading,
      register,
      login,
      logout,
    }),
    [user, loading, register, login, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)

  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider')
  }

  return context
}
