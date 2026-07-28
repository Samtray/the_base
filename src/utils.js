import { useState, useEffect } from 'react'

// Triggers a re-render at a regular interval (default 60s) so relative times update automatically
export function useAutoRefresh(intervalMs = 60000) {
  const [, setTick] = useState(0)
  useEffect(() => {
    const id = setInterval(() => setTick(t => t + 1), intervalMs)
    return () => clearInterval(id)
  }, [intervalMs])
}

export function debounce(fn, delay) {
  let timer = null
  return function (...args) {
    if (timer) clearTimeout(timer)
    timer = setTimeout(() => fn.apply(this, args), delay)
  }
}

// Deterministically generate a vibrant HSL color from a string (e.g. customer name)
export function getAvatarColor(name) {
  let hash = 0
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash)
  }
  // Hue: 0-360, distributed evenly across the color wheel
  const hue = Math.abs(hash) % 360
  // Saturation: 55-75% for vibrant but not overwhelming colors
  const saturation = 55 + (Math.abs(hash >> 4) % 20)
  // Lightness: 45-60% for good contrast with white text
  const lightness = 45 + (Math.abs(hash >> 8) % 15)
  return `hsl(${hue}, ${saturation}%, ${lightness}%)`
}

// Parse a SQLite localtime date string ("YYYY-MM-DD HH:MM:SS") into a Date object
function parseDateStr(dateStr) {
  const [datePart, timePart] = dateStr.split(' ')
  const [y, m, d] = datePart.split('-')
  const [h, min] = timePart.split(':')
  return new Date(y, m - 1, d, h, min)
}

// Format a relative time string in Spanish, e.g. "hace 3 horas", "ayer", "ahora mismo"
export function formatRelativeTime(dateStr) {
  const date = parseDateStr(dateStr)
  const now = new Date()
  const diffMs = date - now
  const diffSeconds = Math.round(diffMs / 1000)

  const rtf = new Intl.RelativeTimeFormat('es', { numeric: 'auto' })

  const intervals = [
    { name: 'year', seconds: 31536000 },
    { name: 'month', seconds: 2592000 },
    { name: 'week', seconds: 604800 },
    { name: 'day', seconds: 86400 },
    { name: 'hour', seconds: 3600 },
    { name: 'minute', seconds: 60 },
    { name: 'second', seconds: 1 }
  ]

  for (const interval of intervals) {
    const value = diffSeconds / interval.seconds
    if (Math.abs(value) >= 1) {
      return rtf.format(Math.round(value), interval.name)
    }
  }

  return rtf.format(0, 'second')
}

// Format the exact date for hover tooltips, e.g. "14 ene 2026, 15:30"
export function formatExactDate(dateStr) {
  const date = parseDateStr(dateStr)
  return date.toLocaleDateString('es-MX', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })
}

// Format a number as Mexican peso currency string, e.g. "$1,234"
export function formatCurrency(amount) {
  const prefix = amount >= 0 ? '' : '-'
  return `${prefix}$${Math.abs(amount).toLocaleString('es-MX', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`
}
