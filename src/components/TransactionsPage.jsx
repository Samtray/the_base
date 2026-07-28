import React, { useState, useEffect, useCallback, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import DescriptionModal from './DescriptionModal'
import PhotoLightbox from './PhotoLightbox'
import { debounce, formatRelativeTime, formatExactDate, useAutoRefresh, formatCurrency } from '../utils'
import { api } from '../api'
import {
  HiOutlineMagnifyingGlass,
  HiOutlineFunnel,
  HiOutlineArrowLeft,
  HiOutlineArrowRight,
  HiOutlinePhoto,
  HiOutlineXMark,
  HiOutlinePencilSquare
} from 'react-icons/hi2'

const LIMIT_OPTIONS = [10, 25, 50, 100]

export default function TransactionsPage() {
  useAutoRefresh()
  const navigate = useNavigate()
  const isFirstRender = useRef(true)
  const [transactions, setTransactions] = useState([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(10)
  const [total, setTotal] = useState(0)
  const [descModalTx, setDescModalTx] = useState(null)
  const [lightboxPhoto, setLightboxPhoto] = useState(null)
  const [showDateId, setShowDateId] = useState(null)

  // Filters
  const [query, setQuery] = useState('')
  const [typeFilter, setTypeFilter] = useState('')
  const [descFilter, setDescFilter] = useState('')
  const [amountMin, setAmountMin] = useState('')
  const [amountMax, setAmountMax] = useState('')
  const [showFilters, setShowFilters] = useState(false)

  const debouncedSearch = useCallback(
    debounce((filters) => {
      loadTransactions(filters)
    }, 300),
    []
  )

  // Build current filter object
  function getFilters(overrides = {}) {
    return {
      query,
      type: typeFilter,
      description: descFilter,
      amountMin: amountMin || null,
      amountMax: amountMax || null,
      page: overrides.page ?? page,
      limit: overrides.limit ?? limit
    }
  }

  useEffect(() => {
    loadTransactions(getFilters())
  }, [page, limit])

  useEffect(() => {
    // Skip on initial mount — page/limit effect already loaded data
    if (isFirstRender.current) {
      isFirstRender.current = false
      return
    }
    setPage(1)
    // Debounced search always starts from page 1 when filters change
    debouncedSearch(getFilters({ page: 1 }))
  }, [query, typeFilter, descFilter, amountMin, amountMax])

  async function loadTransactions(filters) {
    setLoading(true)
    try {
      const result = await api.transactions.search(filters)
      setTransactions(result.transactions || [])
      setTotal(result.total || 0)
    } catch (err) {
      console.error('Failed to search transactions:', err)
    } finally {
      setLoading(false)
    }
  }

  function handleDescriptionSaved(txId, newDesc) {
    setTransactions(prev => prev.map(tx =>
      tx.id === txId ? { ...tx, description: newDesc } : tx
    ))
    setDescModalTx(null)
  }

  async function handleViewPhoto(txId) {
    const result = await api.transactions.getPhoto(txId)
    if (result.photo) {
      setLightboxPhoto(result.photo)
    }
  }

  function clearFilters() {
    setQuery('')
    setTypeFilter('')
    setDescFilter('')
    setAmountMin('')
    setAmountMax('')
    setPage(1)
  }

  const totalPages = Math.ceil(total / limit)
  const hasActiveFilters = query || typeFilter || descFilter || amountMin || amountMax

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h2 className="page-title">Transacciones</h2>
          <p className="page-subtitle">{total} transaccion{total !== 1 ? 'es' : ''}</p>
        </div>
        <button
          className="btn btn-outline-danger d-flex align-items-center gap-2"
          onClick={() => setShowFilters(!showFilters)}
        >
          <HiOutlineFunnel size={16} />
          Filtros
          {hasActiveFilters && <span className="badge bg-danger rounded-pill ms-1" style={{ fontSize: '0.6rem', padding: '0.2em 0.5em' }}>!</span>}
        </button>
      </div>

      {/* Search + Filters */}
      <div className="mb-3">
        <div className="input-group">
          <span className="input-group-text bg-white border-end-0">
            <HiOutlineMagnifyingGlass size={16} />
          </span>
          <input
            type="text"
            className="form-control border-start-0"
            placeholder="Buscar por nombre, apodo o teléfono..."
            value={query}
            onChange={e => setQuery(e.target.value)}
          />
          {query && (
            <button className="btn btn-outline-secondary" onClick={() => setQuery('')}>
              <HiOutlineXMark size={16} />
            </button>
          )}
        </div>
      </div>

      {showFilters && (
        <div className="card mb-3">
          <div className="card-body">
            <div className="row g-2 align-items-end">
              <div className="col-md-2">
                <label className="form-label small">Tipo</label>
                <select className="form-select" value={typeFilter} onChange={e => setTypeFilter(e.target.value)}>
                  <option value="">Todos</option>
                  <option value="add">Agregado</option>
                  <option value="decrement">Restaso</option>
                </select>
              </div>
              <div className="col-md-3">
                <label className="form-label small">Descripción</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Buscar en descripción..."
                  value={descFilter}
                  onChange={e => setDescFilter(e.target.value)}
                />
              </div>
              <div className="col-md-2">
                <label className="form-label small">Monto mínimo</label>
                <input
                  type="number"
                  className="form-control"
                  placeholder="$0"
                  value={amountMin}
                  onChange={e => setAmountMin(e.target.value)}
                />
              </div>
              <div className="col-md-2">
                <label className="form-label small">Monto máximo</label>
                <input
                  type="number"
                  className="form-control"
                  placeholder="$999"
                  value={amountMax}
                  onChange={e => setAmountMax(e.target.value)}
                />
              </div>
              <div className="col-md-3 d-flex gap-2">
                {hasActiveFilters && (
                  <button className="btn btn-outline-secondary flex-fill" onClick={clearFilters}>
                    Limpiar
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Results */}
      <div className="card">
        <div className="card-body p-0">
          {loading ? (
            <div className="text-center py-5">
              <div className="spinner-border text-danger" role="status" />
            </div>
          ) : transactions.length === 0 ? (
            <div className="empty-state py-5">
              <div className="empty-icon"><HiOutlineMagnifyingGlass size={40} /></div>
              <h5>No se encontraron transacciones</h5>
              <p className="text-muted">Intenta ajustar tus filtros de búsqueda</p>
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
                    <th>Fecha</th>
                    <th>Foto</th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.map(tx => (
                    <tr key={tx.id} className="tx-row">
                      <td data-label="Cliente" style={{ cursor: 'pointer' }} onClick={() => navigate(`/customers/${tx.customerId}`)}>
                        <span className="fw-medium">{tx.customerName}</span>
                      </td>
                      <td data-label="Tipo">
                        <span className={`badge ${tx.type === 'add' ? 'bg-success' : 'bg-danger'}`}>
                          {tx.type === 'add' ? 'Agregado' : 'Restado'}
                        </span>
                      </td>
                      <td className={tx.type === 'add' ? 'text-success fw-medium' : 'text-danger fw-medium'} data-label="Monto">
                        {tx.type === 'add' ? '+' : '-'}{formatCurrency(tx.amount)}
                      </td>
                      <td className="desc-cell" onClick={e => { e.stopPropagation(); setDescModalTx(tx) }} data-label="Descripción">
                        <div className="desc-wrapper">
                          <span className="desc-text">{tx.description}</span>
                          <HiOutlinePencilSquare size={12} className="text-muted flex-shrink-0 desc-icon" style={{ opacity: 0.65 }} />
                        </div>
                      </td>
                      <td className="small text-muted" title={formatExactDate(tx.createdAt)} data-label="Fecha"
                        onClick={() => setShowDateId(showDateId === tx.id ? null : tx.id)}
                        style={{ cursor: 'pointer' }}>
                        {showDateId === tx.id ? formatExactDate(tx.createdAt) : formatRelativeTime(tx.createdAt)}
                      </td>
                      <td data-label="Foto">
                        {tx.hasPhoto ? (
                          <button
                            className="btn btn-sm btn-outline-secondary"
                            onClick={e => { e.stopPropagation(); handleViewPhoto(tx.id) }}
                          >
                            <HiOutlinePhoto size={14} />
                          </button>
                        ) : (
                          <span className="text-muted">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Pagination */}
      {total > 0 && (
        <div className="d-flex justify-content-between align-items-center mt-3">
          <div className="d-flex align-items-center gap-2">
            <span className="small text-muted">Mostrar</span>
            <select
              className="form-select form-select-sm"
              style={{ width: 'auto' }}
              value={limit}
              onChange={e => { setLimit(Number(e.target.value)); setPage(1) }}
            >
              {LIMIT_OPTIONS.map(opt => (
                <option key={opt} value={opt}>{opt}</option>
              ))}
            </select>
            <span className="small text-muted">de {total}</span>
          </div>

          {totalPages > 1 && (
            <div className="d-flex align-items-center gap-2">
              <button
                className="btn btn-sm btn-outline-secondary"
                disabled={page <= 1}
                onClick={() => setPage(p => p - 1)}
              >
                <HiOutlineArrowLeft size={14} />
              </button>
              <span className="small text-muted">
                {page} de {totalPages}
              </span>
              <button
                className="btn btn-sm btn-outline-secondary"
                disabled={page >= totalPages}
                onClick={() => setPage(p => p + 1)}
              >
                <HiOutlineArrowRight size={14} />
              </button>
            </div>
          )}
        </div>
      )}

      {descModalTx && (
        <DescriptionModal
          transaction={descModalTx}
          onClose={() => setDescModalTx(null)}
          onSave={(newDesc) => handleDescriptionSaved(descModalTx.id, newDesc)}
        />
      )}

      {lightboxPhoto && (
        <PhotoLightbox
          photo={lightboxPhoto}
          onClose={() => setLightboxPhoto(null)}
        />
      )}
    </div>
  )
}
