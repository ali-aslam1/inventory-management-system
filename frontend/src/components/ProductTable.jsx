const money = new Intl.NumberFormat(undefined, {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

function preferredSupplierName(product) {
  const links = product.suppliers || []
  const pref = links.find((l) => l.is_preferred)
  const row = pref || links[0]
  return row?.supplier?.name ?? '—'
}

export default function ProductTable({
  products,
  isAdmin,
  onEdit,
  onDelete,
  onUpdateStock,
}) {
  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
      <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
        <thead className="bg-slate-50">
          <tr>
            <th className="px-4 py-3 font-semibold text-slate-700">SKU</th>
            <th className="px-4 py-3 font-semibold text-slate-700">Name</th>
            <th className="px-4 py-3 font-semibold text-slate-700">Category</th>
            <th className="px-4 py-3 font-semibold text-slate-700">Supplier (preferred)</th>
            <th className="px-4 py-3 font-semibold text-slate-700">Price</th>
            <th className="px-4 py-3 font-semibold text-slate-700">Stock</th>
            <th className="px-4 py-3 font-semibold text-slate-700">Status</th>
            <th className="px-4 py-3 font-semibold text-slate-700">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {products.map((p) => {
            const low = Number(p.quantity_in_stock) <= Number(p.low_stock_threshold)
            return (
              <tr key={p.id} className="transition-colors hover:bg-slate-50">
                <td className="px-4 py-3 font-mono text-xs">{p.sku}</td>
                <td className="px-4 py-3 font-medium text-slate-900">{p.name}</td>
                <td className="px-4 py-3 text-slate-600">{p.category?.name ?? '—'}</td>
                <td className="px-4 py-3 text-slate-600">{preferredSupplierName(p)}</td>
                <td className="px-4 py-3 tabular-nums">{money.format(Number(p.price))}</td>
                <td className="px-4 py-3 tabular-nums">{p.quantity_in_stock}</td>
                <td className="px-4 py-3">
                  {low ? (
                    <span className="inline-flex rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-medium text-red-800">
                      Low Stock
                    </span>
                  ) : (
                    <span className="inline-flex rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-800">
                      OK
                    </span>
                  )}
                </td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => onUpdateStock(p)}
                      className="rounded-md bg-slate-100 px-2 py-1 text-xs font-medium text-slate-800 hover:bg-slate-200"
                    >
                      Update Stock
                    </button>
                    {isAdmin ? (
                      <>
                        <button
                          type="button"
                          onClick={() => onEdit(p)}
                          className="rounded-md bg-indigo-600 px-2 py-1 text-xs font-medium text-white hover:bg-indigo-700"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => onDelete(p)}
                          className="rounded-md bg-red-600 px-2 py-1 text-xs font-medium text-white hover:bg-red-700"
                        >
                          Delete
                        </button>
                      </>
                    ) : null}
                  </div>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
      {!products.length ? (
        <p className="p-6 text-center text-sm text-slate-500">No products match the current filters.</p>
      ) : null}
    </div>
  )
}
