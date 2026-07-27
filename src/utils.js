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
