import React, { useState, useEffect } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './contexts/AuthContext'
import Layout from './components/Layout'
import Login from './components/Login'
import Setup from './components/Setup'
import Dashboard from './components/Dashboard'
import CustomerList from './components/CustomerList'
import CustomerDetail from './components/CustomerDetail'
import Settings from './components/Settings'
import TransactionsPage from './components/TransactionsPage'

function AppContent() {
  const { isAuthenticated, isLoading, isSetup } = useAuth()

  if (isLoading) {
    return (
      <div className="loading-screen">
        <div className="loading-content">
          <div className="spinner-border text-danger mb-3" role="status">
            <span className="visually-hidden">Loading...</span>
          </div>
          <h5 className="text-secondary">Cargando...</h5>
        </div>
      </div>
    )
  }

  if (!isSetup) {
    return <Setup />
  }

  if (!isAuthenticated) {
    return <Login />
  }

  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/customers" element={<CustomerList />} />
        <Route path="/customers/:id" element={<CustomerDetail />} />
        <Route path="/transactions" element={<TransactionsPage />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Layout>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  )
}
