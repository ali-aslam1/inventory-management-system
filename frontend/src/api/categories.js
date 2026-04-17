import { apiFetch } from './client'

export function fetchCategories() {
  return apiFetch('/api/categories/')
}
