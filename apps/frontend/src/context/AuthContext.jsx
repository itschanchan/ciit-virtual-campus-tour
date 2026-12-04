import { useCallback, useEffect, useMemo, useState } from 'react'
import { AuthContext } from './AuthContextType'
import { buildApiUrl, readJson } from '../lib/api'

const ADMIN_TAB_SESSION_KEY = 'ciit-admin-tab-session'
const SERVICE_UNAVAILABLE_MESSAGE = 'Unable to reach the admin service. Please try again later.'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  const checkSession = useCallback(async () => {
    if (sessionStorage.getItem(ADMIN_TAB_SESSION_KEY) !== 'active') {
      return false
    }

    try {
      const response = await fetch(buildApiUrl('/api/admin/session'), {
        credentials: 'include',
      })

      if (!response.ok) {
        sessionStorage.removeItem(ADMIN_TAB_SESSION_KEY)
        setUser(null)
        setLoading(false)
        return false
      }

      const data = await readJson(response)
      const sessionUser = data?.user ?? null

      if (!sessionUser) {
        sessionStorage.removeItem(ADMIN_TAB_SESSION_KEY)
      }

      setUser(sessionUser)
      setLoading(false)
      return Boolean(sessionUser)
    } catch {
      setUser(null)
      setLoading(false)
      return false
    }
  }, [])

  useEffect(() => {
    let mounted = true

    // eslint-disable-next-line react-hooks/set-state-in-effect -- deferred via setTimeout in callback
    checkSession().then(() => {
      if (mounted) {
        setTimeout(() => {
          if (mounted) {
            setLoading(false)
          }
        }, 0)
      }
    })

    return () => {
      mounted = false
    }
  }, [checkSession])

  const login = useCallback(async (credentials) => {
    const response = await fetch(buildApiUrl('/api/admin/login'), {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(credentials),
    })

    const data = await readJson(response)

    if (!response.ok) {
      const message = data?.error?.message ?? SERVICE_UNAVAILABLE_MESSAGE
      throw new Error(message)
    }

    const sessionUser = data?.user ?? null
    if (sessionUser) {
      sessionStorage.setItem(ADMIN_TAB_SESSION_KEY, 'active')
    }

    setUser(sessionUser)
    return data
  }, [])

  const logout = useCallback(async () => {
    try {
      await fetch(buildApiUrl('/api/admin/logout'), {
        method: 'POST',
        credentials: 'include',
      })
    } catch {
      // Ignore network errors; local cleanup happens regardless
    } finally {
      sessionStorage.removeItem(ADMIN_TAB_SESSION_KEY)
      setUser(null)
    }
  }, [])

  const updateUser = useCallback((userData) => {
    setUser((prev) => (prev ? { ...prev, ...userData } : null))
  }, [])

  const value = useMemo(
    () => ({
      user,
      loading,
      isAuthenticated: Boolean(user),
      login,
      logout,
      checkSession,
      updateUser,
    }),
    [user, loading, login, logout, checkSession, updateUser],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}


