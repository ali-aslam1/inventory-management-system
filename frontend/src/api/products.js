import { apiFetch } from './client'

export function fetchProducts() {
  return apiFetch('/api/products/')
}

export function createProduct(payload) {
  return apiFetch('/api/products/', {
    method: 'POST',
    body: payload,
  })
}

export function updateProduct(id, payload) {
  return apiFetch(`/api/products/${id}`, {
    method: 'PUT',
    body: payload,
  })
}

export function deleteProduct(id) {
  return apiFetch(`/api/products/${id}`, { method: 'DELETE' })
}

export function linkProductSupplier(productId, payload) {
  return apiFetch(`/api/products/${productId}/suppliers`, {
    method: 'POST',
    body: payload,
  })
}
