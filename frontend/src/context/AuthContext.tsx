import React, { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { api, clearStoredTokens, getStoredToken, setStoredTokens } from '../api/client'
import type { User } from '../types'

interface AuthContextValue {
  user: User | null
  loading: boolean
  login: (email: string, password: string, remember?: boolean) => Promise<User>
  register: (payload: { email: string; username: string; password: string; display_name?: string }) => Promise<User>
  logout: () => Promise<void>
  refreshUser: () => Promise<void>
  setUser: React.Dispatch<React.SetStateAction<User | null>>
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined)

export const applyThemePreferences = (themeMode?: string, pastelTheme?: string) => {
  const root = document.documentElement
  if (themeMode === 'dark') {
    root.classList.add('dark')
  } else {
    root.classList.remove('dark')
  }
  if (pastelTheme) {
    root.setAttribute('data-pastel', pastelTheme)
  } else {
    root.setAttribute('data-pastel', 'blush')
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  const refreshUser = useCallback(async () => {
    const token = getStoredToken('lbl_access_token')
    if (!token) {
      setUser(null)
      setLoading(false)
      return
    }
    try {
      const res = await api.get<User>('/auth/me/')
      setUser(res.data)
      applyThemePreferences(res.data.preferences?.theme_mode, res.data.preferences?.pastel_theme)
    } catch {
      clearStoredTokens()
      setUser(null)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    refreshUser()
  }, [refreshUser])

  const login = async (email: string, password: string, remember = true) => {
    const res = await api.post<{ user: User; tokens: { access: string; refresh: string } }>('/auth/login/', {
      email,
      password,
    })
    setStoredTokens(res.data.tokens.access, res.data.tokens.refresh, remember)
    setUser(res.data.user)
    applyThemePreferences(res.data.user.preferences?.theme_mode, res.data.user.preferences?.pastel_theme)
    return res.data.user
  }

  const register = async (payload: { email: string; username: string; password: string; display_name?: string }) => {
    const res = await api.post<{ user: User; tokens: { access: string; refresh: string } }>('/auth/register/', payload)
    setStoredTokens(res.data.tokens.access, res.data.tokens.refresh, true)
    setUser(res.data.user)
    applyThemePreferences(res.data.user.preferences?.theme_mode, res.data.user.preferences?.pastel_theme)
    return res.data.user
  }

  const logout = async () => {
    const refresh = getStoredToken('lbl_refresh_token')
    try {
      await api.post('/auth/logout/', { refresh })
    } catch {
      // ignore
    } finally {
      clearStoredTokens()
      setUser(null)
      applyThemePreferences('light', 'blush')
    }
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, refreshUser, setUser }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
