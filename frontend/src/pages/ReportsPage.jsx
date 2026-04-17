import { useEffect, useMemo, useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { fetchProducts } from '../api/products'
import { fetchStockLogs } from '../api/stockLogs'
import ErrorAlert from '../components/ErrorAlert'
import LowStockAlerts from '../components/LowStockAlerts'
import { aggregateStockActivityByDay } from '../utils/stockActivity'

const BAR_COLORS = [
  '#4f46e5',
  '#0ea5e9',
  '#10b981',
  '#f59e0b',
  '#ec4899',
  '#8b5cf6',
  '#14b8a6',
  '#f97316',
]

export default function ReportsPage() {
  const [products, setProducts] = useState([])
  const [stockLogs, setStockLogs] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      setError('')
      setLoading(true)
      try {
        const results = await Promise.all([fetchProducts(), fetchStockLogs(200)])
        if (!cancelled) {
          setProducts(results[0])
          setStockLogs(results[1])
        }
      } catch (e) {
        if (!cancelled) setError(e?.message || 'Failed to load reports')
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  const barData = useMemo(() => {
    const map = new Map()
    for (const p of products) {
      const name = p.category?.name ?? 'Unknown'
      map.set(name, (map.get(name) || 0) + Number(p.quantity_in_stock))
    }
    return Array.from(map.entries()).map(([name, total]) => ({ name, total }))
  }, [products])

  const lineData = useMemo(() => aggregateStockActivityByDay(stockLogs), [stockLogs])

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Reports</h1>
        <p className="text-slate-600">Visualize stock levels and movement.</p>
      </div>

      <ErrorAlert message={error} onDismiss={() => setError('')} />

      {loading ? (
        <p className="text-slate-500">Loading…</p>
      ) : (
        <>
          <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <h2 className="mb-3 text-sm font-semibold text-slate-800">
              Stock levels by category
            </h2>
            <div className="h-72 w-full md:h-80">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={barData} margin={{ top: 8, right: 8, left: 0, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="total" name="Quantity" radius={[4, 4, 0, 0]}>
                    {barData.map((_, i) => (
                      <Cell key={`bar-${i}`} fill={BAR_COLORS[i % BAR_COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <h2 className="mb-3 text-sm font-semibold text-slate-800">
              Stock activity over time
            </h2>
            <p className="mb-2 text-xs text-slate-500">
              Net quantity change per day (sum of log entries).
            </p>
            <div className="h-72 w-full md:h-80">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={lineData} margin={{ top: 8, right: 8, left: 0, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <ReferenceLine y={0} stroke="#64748b" strokeDasharray="4 4" />
                  <Line
                    type="monotone"
                    dataKey="net"
                    name="Net change"
                    stroke="#4f46e5"
                    strokeWidth={2}
                    dot={{ r: 3 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </section>

          <LowStockAlerts products={products} title="Low stock alerts" />
        </>
      )}
    </div>
  )
}
