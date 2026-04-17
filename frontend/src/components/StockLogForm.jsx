import { useEffect, useState } from 'react'

const empty = {
  product_id: '',
  change_type: 'restock',
  quantity_change: '',
  note: '',
}

export default function StockLogForm({ open, onClose, product, products, onSuccess }) {
  const [form, setForm] = useState(empty)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!open) return
    setError('')
    if (product) {
      setForm({
        product_id: String(product.id),
        change_type: 'restock',
        quantity_change: '',
        note: '',
      })
    } else {
      setForm(empty)
    }
  }, [open, product])

  if (!open) return null

  function handleChange(e) {
    const { name, value } = e.target
    setForm((f) => ({ ...f, [name]: value }))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setSaving(true)
    try {
      const payload = {
        product_id: parseInt(form.product_id, 10),
        change_type: form.change_type,
        quantity_change: parseInt(form.quantity_change, 10),
        note: form.note.trim() || null,
      }
      await onSuccess(payload)
      onClose()
    } catch (err) {
      setError(err?.message || 'Request failed')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl" role="dialog" aria-modal="true">
        <h2 className="text-lg font-semibold text-slate-900">Update stock</h2>
        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700">Product</label>
            <select
              name="product_id"
              value={form.product_id}
              onChange={handleChange}
              required
              disabled={Boolean(product)}
              className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-100"
            >
              {!product ? <option value="">Select…</option> : null}
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.sku} — {p.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700">Change type</label>
            <select
              name="change_type"
              value={form.change_type}
              onChange={handleChange}
              className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            >
              <option value="restock">restock</option>
              <option value="sale">sale</option>
              <option value="adjustment">adjustment</option>
              <option value="return">return</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700">Quantity change</label>
            <input
              name="quantity_change"
              type="number"
              value={form.quantity_change}
              onChange={handleChange}
              required
              placeholder="e.g. 10 or -5"
              className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            />
            <p className="mt-1 text-xs text-slate-500">Use negative values for sales.</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700">Note</label>
            <textarea
              name="note"
              value={form.note}
              onChange={handleChange}
              rows={3}
              className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          {error ? <p className="text-sm text-red-600">{error}</p> : null}
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
            >
              {saving ? 'Saving…' : 'Submit'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
