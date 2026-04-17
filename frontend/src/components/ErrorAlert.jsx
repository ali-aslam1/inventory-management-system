export default function ErrorAlert({ message, onDismiss, className = '' }) {
  if (!message) return null
  return (
    <div
      className={`flex items-start justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-red-900 shadow-sm ${className}`}
      role="alert"
    >
      <p className="text-sm">{message}</p>
      <button
        type="button"
        onClick={onDismiss}
        className="shrink-0 rounded p-1 text-red-700 hover:bg-red-100"
        aria-label="Dismiss"
      >
        ×
      </button>
    </div>
  )
}
