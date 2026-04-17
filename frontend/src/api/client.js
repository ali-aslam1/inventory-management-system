const API_BASE = 'http://localhost:8000'

function normalizePath(path) {
  if (path.startsWith('http')) return path
  const p = path.startsWith('/') ? path : `/${path}`
  return `${API_BASE}${p}`
}

function decodeJwtPayload(token) {
  if (!token) return null
  try {
    const part = token.split('.')[1]
    if (!part) return null
    const base64 = part.replace(/-/g, '+').replace(/_/g, '/')
    const pad = base64.length % 4
    const padded = pad ? base64 + '='.repeat(4 - pad) : base64
    return JSON.parse(atob(padded))
  } catch {
    return null
  }
}

/**
 * @param {string} path - e.g. `/api/products/`
 * @param {RequestInit} options
 */
export async function apiFetch(path, options = {}) {
  const url = normalizePath(path)
  const token = localStorage.getItem('token')
  const headers = new Headers(options.headers || {})

  let body = options.body
  if (
    body &&
    typeof body === 'object' &&
    !(body instanceof FormData) &&
    !(body instanceof URLSearchParams) &&
    !(body instanceof Blob)
  ) {
    body = JSON.stringify(body)
    if (!headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json')
    }
  }

  if (token) {
    headers.set('Authorization', `Bearer ${token}`)
  }

  const res = await fetch(url, { ...options, headers, body })
  const text = await res.text()
  let data = null
  try {
    data = text ? JSON.parse(text) : null
  } catch {
    data = text
  }

  if (!res.ok) {
    let message = res.statusText
    if (data && typeof data === 'object' && data.detail !== undefined) {
      const d = data.detail
      message = Array.isArray(d)
        ? d.map((e) => (e.msg ? `${e.loc?.join?.('.')}: ${e.msg}` : String(e))).join('; ')
        : String(d)
    } else if (typeof data === 'string') {
      message = data
    }
    throw new Error(message || `HTTP ${res.status}`)
  }

  return data
}

/** @returns {'admin' | 'staff' | null} */
export function getRole() {
  const token = localStorage.getItem('token')
  const payload = decodeJwtPayload(token)
  const role = payload?.role
  if (role === 'admin' || role === 'staff') return role
  return null
}

/** Username from JWT `sub` */
export function getUsername() {
  const token = localStorage.getItem('token')
  const payload = decodeJwtPayload(token)
  return payload?.sub ?? null
}

/** OAuth2 password flow (form body). */
export function login(username, password) {
  const body = new URLSearchParams()
  body.append('username', username)
  body.append('password', password)
  return apiFetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  })
}
