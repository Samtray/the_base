import React, { createContext, useContext, useState, useEffect } from 'react'
import { api } from '../api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [isSetup, setIsSetup] = useState(false)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    checkSetup()
  }, [])

  async function checkSetup() {
    try {
      const result = await api.auth.checkSetup()
      setIsSetup(result.isSetup)
    } catch (err) {
      console.error('Failed to check setup:', err)
    } finally {
      setIsLoading(false)
    }
  }

  async function login(pin) {
    try {
      const result = await api.auth.login(pin)
      if (result.success) {
        setIsAuthenticated(true)
        return { success: true }
      }
      return result
    } catch (err) {
      return { success: false, error: 'Connection error' }
    }
  }

  async function setup(pin) {
    try {
      const result = await api.auth.setup(pin)
      if (result.success) {
        setIsSetup(true)
        setIsAuthenticated(true)
        return { success: true }
      }
      return result
    } catch (err) {
      return { success: false, error: 'Connection error' }
    }
  }

  function logout() {
    setIsAuthenticated(false)
  }

  return (
    <AuthContext.Provider value={{
      isAuthenticated,
      isSetup,
      isLoading,
      login,
      setup,
      logout
    }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
