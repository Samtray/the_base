import React, { useState, useRef, useEffect } from 'react'
import { useAuth } from '../contexts/AuthContext'

export default function Login() {
  const [pin, setPin] = useState(['', '', '', '', '', ''])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const inputRefs = useRef([])
  const { login } = useAuth()

  useEffect(() => {
    inputRefs.current[0]?.focus()
  }, [])

  function handleChange(index, value) {
    if (value.length > 1) return
    const newPin = [...pin]
    newPin[index] = value
    setPin(newPin)
    setError('')

    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus()
    }

    // Auto-submit when all digits are filled
    if (index === 5 && value) {
      handleSubmit(newPin)
    }
  }

  function handleKeyDown(index, e) {
    if (e.key === 'Backspace' && !pin[index] && index > 0) {
      inputRefs.current[index - 1]?.focus()
    }
    if (e.key === 'Enter') {
      handleSubmit(pin)
    }
  }

  async function handleSubmit(pinArray) {
    const pinStr = pinArray.join('')
    if (pinStr.length < 4) {
      setError('Ingresa tu PIN completo')
      return
    }

    setLoading(true)
    setError('')

    try {
      const result = await login(pinStr)
      if (!result.success) {
        setError(result.error || 'PIN incorrecto')
        setPin(['', '', '', '', '', ''])
        inputRefs.current[0]?.focus()
      }
    } catch {
      setError('Error de conexión')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-screen">
      <div className="auth-card">
        <div className="auth-logo">
          <img src="./TheBaseLogo.jpg" alt="The Base" className="auth-logo-img" />
          <h1 className="auth-title">The Base</h1>
          <p className="auth-subtitle">Sistema de Crédito</p>
        </div>

        <div className="auth-form">
          <label className="auth-label">PIN de Administrador</label>
          <div className="pin-input-group">
            {pin.map((digit, index) => (
              <input
                key={index}
                ref={el => inputRefs.current[index] = el}
                type="password"
                maxLength={1}
                value={digit}
                onChange={e => handleChange(index, e.target.value)}
                onKeyDown={e => handleKeyDown(index, e)}
                className={`pin-digit ${error ? 'is-invalid' : ''} ${digit ? 'filled' : ''}`}
                disabled={loading}
                autoComplete="off"
                inputMode="numeric"
              />
            ))}
          </div>

          {error && <p className="auth-error">{error}</p>}

          <button
            className="btn btn-danger auth-btn"
            onClick={() => handleSubmit(pin)}
            disabled={loading || pin.join('').length < 4}
          >
            {loading ? (
              <span className="spinner-border spinner-border-sm me-2" role="status" />
            ) : null}
            {loading ? 'Verificando...' : 'Desbloquear'}
          </button>
        </div>
      </div>
    </div>
  )
}
