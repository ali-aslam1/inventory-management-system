import { apiFetch } from './client'

export function fetchStockLogs(limit = 200) {
  const q = new URLSearchParams({ limit: String(limit) })
  return apiFetch(`/api/stock-logs/?${q.toString()}`)
}

export function createStockLog(payload) {
  return apiFetch('/api/stock-logs/', {
    method: 'POST',
    body: payload,
  })
}
