import { useCallback, useEffect, useMemo, useState } from 'react'
import { getRole } from '../api/client'
import { fetchCategories } from '../api/categories'
import { createProduct, deleteProduct, fetchProducts, updateProduct } from '../api/products'
import { createStockLog } from '../api/stockLogs'
import ErrorAlert from '../components/ErrorAlert'
import ProductForm from '../components/ProductForm'
import ProductTable from '../components/ProductTable'
import StockLogForm from '../components/StockLogForm'

export default function ProductsPage() {
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [deleteError, setDeleteError] = useState('')

  const [search, setSearch] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [lowStockOnly, setLowStockOnly] = useState(false)

  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState(null)

  const [stockOpen, setStockOpen] = useState(false)
  const [stockProduct, setStockProduct] = useState(null)

  const isAdmin = getRole() === 'admin'

  const loadProducts = useCallback(async () => {
    try {
      const list = await fetchProducts()
      setProducts(list)
    } catch (e) {
      setError(e?.message || 'Failed to refresh products')
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      setError('')
      setLoading(true)
      try {
        const [p, c] = await Promise.all([fetchProducts(), fetchCategories()])
        if (!cancelled) {
          setProducts(p)
          setCategories(c)
        }
      } catch (e) {
        if (!cancelled) setError(e?.message || 'Failed to load')
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  const filtered = useMemo(() => {
    let list = products
    const q = search.trim().toLowerCase()
    if (q) {
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q),
      )
    }
    if (categoryId) {
      const id = Number(categoryId)
      list = list.filter((p) => p.category_id === id)
    }
    if (lowStockOnly) {
      list = list.filter(
        (p) => Number(p.quantity_in_stock) <= Number(p.low_stock_threshold),
      )
    }
    return list
  }, [products, search, categoryId, lowStockOnly])

  async function handleSaveProduct(payload, id) {
    if (id) await updateProduct(id, payload)
    else await createProduct(payload)
    await loadProducts()
  }

  async function handleDelete(p) {
    setDeleteError('')
    if (!window.confirm(`Delete product ${p.sku} — ${p.name}?`)) return
    try {
      await deleteProduct(p.id)
      await loadProducts()
    } catch (e) {
      setDeleteError(e?.message || 'Delete failed')
    }
  }

  async function handleStockSubmit(payload) {
    try {
      await createStockLog(payload)
      await loadProducts()
    } catch (e) {
      setError(e?.message || 'Failed to update stock')
    }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Products</h1>
          <p className="text-slate-600">Search and filter the catalog.</p>
        </div>
        {isAdmin ? (
          <button
            type="button"
            onClick={() => {
              setEditing(null)
              setFormOpen(true)
            }}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-indigo-700"
          >
            Add product
          </button>
        ) : null}
      </div>

      <ErrorAlert message={error} onDismiss={() => setError('')} />
      <ErrorAlert message={deleteError} onDismiss={() => setDeleteError('')} />

      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:flex-wrap sm:items-end">
        <div className="min-w-[200px] flex-1">
          <label className="block text-xs font-medium text-slate-500">Search</label>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Name or SKU"
            className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <div className="min-w-[180px]">
          <label className="block text-xs font-medium text-slate-500">Category</label>
          <select
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
          >
            <option value="">All categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-700">
          <input
            type="checkbox"
            checked={lowStockOnly}
            onChange={(e) => setLowStockOnly(e.target.checked)}
          />
          Low stock only
        </label>
      </div>

      {loading ? (
        <p className="text-slate-500">Loading…</p>
      ) : (
        <ProductTable
          products={filtered}
          isAdmin={isAdmin}
          onEdit={(p) => {
            setEditing(p)
            setFormOpen(true)
          }}
          onDelete={handleDelete}
          onUpdateStock={(p) => {
            setStockProduct(p)
            setStockOpen(true)
          }}
        />
      )}

      <ProductForm
        open={formOpen}
        onClose={() => {
          setFormOpen(false)
          setEditing(null)
        }}
        product={editing}
        categories={categories}
        onSuccess={handleSaveProduct}
      />

      <StockLogForm
        open={stockOpen}
        onClose={() => {
          setStockOpen(false)
          setStockProduct(null)
        }}
        product={stockProduct}
        products={products}
        onSuccess={handleStockSubmit}
      />
    </div>
  )
}
