import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatedNumber } from './AnimatedNumber'
import DescriptionModal from './DescriptionModal'
import {
  HiOutlineUsers,
  HiOutlineCurrencyDollar,
  HiOutlineArrowTrendingUp,
  HiOutlineTrophy,
  HiOutlinePlusCircle,
  HiOutlineArrowRight
} from 'react-icons/hi2'

export default function Dashboard() {
  const [stats, setStats] = useState(null)
  const [recentTransactions, setRecentTransactions] = useState([])
  const [loading, setLoading] = useState(true)
  const [descModalTx, setDescModalTx] = useState(null)
  const navigate = useNavigate()

  useEffect(() => {
    loadData()
  }, [])

  async function loadData() {
    try {
      const [statsResult, txResult] = await Promise.all([
        window.api.dashboard.stats(),
        window.api.transactions.recent(8)
      ])
      setStats(statsResult)
      setRecentTransactions(txResult.transactions || [])
    } catch (err) {
      console.error('Failed to load dashboard:', err)
    } finally {
      setLoading(false)
    }
  }

  function handleDescriptionSaved(txId, newDesc) {
    setRecentTransactions(prev => prev.map(tx =>
      tx.id === txId ? { ...tx, description: newDesc } : tx
    ))
    setDescModalTx(null)
  }

  function formatTime(dateStr) {
    const [datePart, timePart] = dateStr.split(' ')
    const [y, m, d] = datePart.split('-')
    const [h, min] = timePart.split(':')
    const date = new Date(y, m - 1, d, h, min)
    return date.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' })
  }

  function formatCurrency(amount) {
    return `$${Math.abs(amount).toLocaleString('es-MX', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`
  }

  if (loading) {
    return (
      <div className="page-loading">
        <div className="spinner-border text-danger" role="status" />
      </div>
    )
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <h2 className="page-title">Panel Principal</h2>
      </div>

      <div className="stats-grid">
        <div className="stat-card stat-card-total">
          <div className="stat-icon"><HiOutlineUsers size={24} /></div>
          <div className="stat-info">
            <span className="stat-label">Total Clientes</span>
            <AnimatedNumber value={stats?.totalCustomers || 0} className="stat-value" />
          </div>
        </div>

        <div className="stat-card stat-card-credits">
          <div className="stat-icon"><HiOutlineCurrencyDollar size={24} /></div>
          <div className="stat-info">
            <span className="stat-label">Total de Crédito</span>
            <AnimatedNumber
              value={stats?.totalCredits || 0}
              prefix="$"
              className="stat-value"
              decimals={2}
            />
          </div>
        </div>

        <div className="stat-card stat-card-today">
          <div className="stat-icon"><HiOutlineArrowTrendingUp size={24} /></div>
          <div className="stat-info">
            <span className="stat-label">Operaciones Hoy</span>
            <AnimatedNumber value={stats?.todayTransactions || 0} className="stat-value" />
          </div>
        </div>

        <div className="stat-card stat-card-top">
          <div className="stat-icon"><HiOutlineTrophy size={24} /></div>
          <div className="stat-info">
            <span className="stat-label">Mejor Cliente</span>
            {stats?.topCustomer ? (
              <>
                <span className="stat-value-sm">{stats.topCustomer.name}</span>
                <span className="stat-sub-value">{formatCurrency(stats.topCustomer.balance)}</span>
              </>
            ) : (
              <span className="stat-value-sm">Sin clientes</span>
            )}
          </div>
        </div>
      </div>

      <div className="dashboard-actions">
        <button
          className="btn btn-danger btn-lg d-flex align-items-center gap-2"
          onClick={() => navigate('/customers')}
        >
          <HiOutlinePlusCircle size={20} />
          Nueva Transacción
        </button>
      </div>

      <div className="card mt-4">
        <div className="card-header d-flex justify-content-between align-items-center">
          <h5 className="mb-0">Transacciones Recientes</h5>
          <button
            className="btn btn-sm btn-outline-danger"
            onClick={() => navigate('/transactions')}
          >
            Ver todas <HiOutlineArrowRight size={14} />
          </button>
        </div>
        <div className="card-body p-0">
          {recentTransactions.length === 0 ? (
            <div className="empty-state">
              <p className="text-muted mb-0">No hay transacciones aún</p>
            </div>
          ) : (
            <div className="table-responsive">
              <table className="table table-hover mb-0">
                <thead>
                  <tr>
                    <th>Cliente</th>
                    <th>Tipo</th>
                    <th>Monto</th>
                    <th>Descripción</th>
                    <th>Hora</th>
                  </tr>
                </thead>
                <tbody>
                  {recentTransactions.map(tx => (
                    <tr key={tx.id} className="tx-row" style={{ cursor: 'pointer' }}
                      onClick={() => navigate(`/customers/${tx.customerId}`)}>
                      <td>
                        <span className="fw-medium">{tx.customerName}</span>
                      </td>
                      <td>
                        <span className={`badge ${tx.type === 'add' ? 'bg-success' : 'bg-danger'}`}>
                          {tx.type === 'add' ? 'Agregado' : 'Decremento'}
                        </span>
                      </td>
                      <td className={tx.type === 'add' ? 'text-success fw-medium' : 'text-danger fw-medium'}>
                        {tx.type === 'add' ? '+' : '-'}{formatCurrency(tx.amount)}
                      </td>
                      <td className="desc-cell" onClick={e => { e.stopPropagation(); setDescModalTx(tx) }}>
                        <span className="desc-text">{tx.description}</span>
                      </td>
                      <td className="text-muted small">
                        {formatTime(tx.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {descModalTx && (
        <DescriptionModal
          transaction={descModalTx}
          onClose={() => setDescModalTx(null)}
          onSave={(newDesc) => handleDescriptionSaved(descModalTx.id, newDesc)}
        />
      )}
    </div>
  )
}
