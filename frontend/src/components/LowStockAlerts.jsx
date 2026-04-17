function preferredSupplierName(product) {
  const links = product.suppliers || []
  const pref = links.find((l) => l.is_preferred)
  const row = pref || links[0]
  return row?.supplier?.name ?? '—'
}

function rowClass(qty, threshold) {
  const q = Number(qty)
  const t = Number(threshold)
  if (q === 0) return 'bg-red-50 hover:bg-red-100/80'
  if (q > 0 && q <= t) return 'bg-amber-50 hover:bg-amber-100/80'
  return 'hover:bg-slate-50'
}

export default function LowStockAlerts({ products, title = 'Low stock alerts' }) {
  const low = (products || []).filter(
    (p) => Number(p.quantity_in_stock) <= Number(p.low_stock_threshold),
  )

  if (!low.length) {
    return (
      <section className="rounded-xl border border-emerald-200 bg-white p-4 shadow-sm">
        <h2 className="text-sm font-semibold text-emerald-900">{title}</h2>
        <p className="mt-2 text-sm text-emerald-800">
          All products are above their low-stock thresholds.
        </p>
      </section>
    )
  }

  return (
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="border-b border-slate-100 px-4 py-3">
        <h2 className="text-sm font-semibold text-slate-900">{title}</h2>
      </div>
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
          <thead className="bg-slate-50">
            <tr>
              <th className="px-4 py-3 font-semibold text-slate-700">SKU</th>
              <th className="px-4 py-3 font-semibold text-slate-700">Name</th>
              <th className="px-4 py-3 font-semibold text-slate-700">Category</th>
              <th className="px-4 py-3 font-semibold text-slate-700">Current Stock</th>
              <th className="px-4 py-3 font-semibold text-slate-700">Threshold</th>
              <th className="px-4 py-3 font-semibold text-slate-700">Preferred Supplier</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {low.map((p) => (
              <tr key={p.id} className={rowClass(p.quantity_in_stock, p.low_stock_threshold)}>
                <td className="px-4 py-3 font-mono text-xs text-slate-800">{p.sku}</td>
                <td className="px-4 py-3 font-medium text-slate-900">{p.name}</td>
                <td className="px-4 py-3 text-slate-600">{p.category?.name ?? '—'}</td>
                <td className="px-4 py-3 tabular-nums text-slate-800">{p.quantity_in_stock}</td>
                <td className="px-4 py-3 tabular-nums text-slate-600">{p.low_stock_threshold}</td>
                <td className="px-4 py-3 text-slate-700">{preferredSupplierName(p)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}
