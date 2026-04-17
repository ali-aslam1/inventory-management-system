import { useEffect, useMemo, useState } from 'react'
import { fetchProducts } from '../api/products'
import { fetchCategories } from '../api/categories'
import { fetchStockLogs } from '../api/stockLogs'
import ErrorAlert from '../components/ErrorAlert'
import LowStockAlerts from '../components/LowStockAlerts'
import StatCard from '../components/StatCard'
import StockByCategoryBarChart from '../components/StockByCategoryBarChart'

const pkr = new Intl.NumberFormat('en-PK', {
  style: 'currency',
  currency: 'PKR',
  maximumFractionDigits: 0,
})

export default function DashboardPage() {
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      setError('')
      setLoading(true)
      try {
        const results = await Promise.all([
          fetchProducts(),
          fetchCategories(),
          fetchStockLogs(200),
        ])
        if (!cancelled) {
          setProducts(results[0])
          setCategories(results[1])
        }
      } catch (e) {
        if (!cancelled) setError(e?.message || 'Failed to load dashboard')
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  const lowCount = useMemo(
    () =>
      products.filter(
        (x) => Number(x.quantity_in_stock) <= Number(x.low_stock_threshold),
      ).length,
    [products],
  )

  const inventoryValue = useMemo(() => {
    return products.reduce(
      (sum, p) => sum + Number(p.price) * Number(p.quantity_in_stock),
      0,
    )
  }, [products])

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Dashboard</h1>
        <p className="text-slate-600">Overview of inventory health.</p>
      </div>

      <ErrorAlert message={error} onDismiss={() => setError('')} />

      {loading ? (
        <p className="text-slate-500">Loading…</p>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              title="Total Products"
              value={String(products.length)}
              hint="SKUs in catalog"
            />
            <StatCard title="Total Categories" value={String(categories.length)} />
            <StatCard
              title="Low Stock Items"
              value={String(lowCount)}
              hint="At or below threshold"
            />
            <StatCard
              title="Total Inventory Value"
              value={pkr.format(inventoryValue)}
              hint="Sum of price × quantity"
            />
          </div>

          <StockByCategoryBarChart products={products} />

          <LowStockAlerts products={products} title="Low stock alerts" />
        </>
      )}
    </div>
  )
}
