import { NavLink, useNavigate } from 'react-router-dom'
import { getUsername } from '../api/client'

const items = [
  { to: '/dashboard', label: 'Dashboard' },
  { to: '/products', label: 'Products' },
  { to: '/reports', label: 'Reports' },
]

const linkClass =
  'rounded-md px-3 py-2 text-sm font-medium transition-colors md:block '

function navClass({ isActive }) {
  return (
    linkClass +
    (isActive ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100')
  )
}

export default function Navbar() {
  const navigate = useNavigate()
  const username = getUsername()

  function logout() {
    localStorage.removeItem('token')
    navigate('/login', { replace: true })
  }

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white shadow-sm md:hidden">
        <div className="flex flex-col gap-3 px-4 py-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-lg font-semibold text-slate-900">Inventory</span>
            <button
              type="button"
              onClick={logout}
              className="shrink-0 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Log out
            </button>
          </div>
          <nav className="flex flex-wrap gap-1 border-t border-slate-100 pt-3">
            {items.map(({ to, label }) => (
              <NavLink key={to} to={to} className={navClass}>
                {label}
              </NavLink>
            ))}
          </nav>
          <p className="text-xs text-slate-500">
            Signed in as <span className="font-medium text-slate-800">{username ?? '—'}</span>
          </p>
        </div>
      </header>

      <aside className="hidden min-h-screen w-56 shrink-0 flex-col border-r border-slate-200 bg-white shadow-sm md:flex">
        <div className="flex flex-1 flex-col gap-6 p-5">
          <span className="text-lg font-semibold text-slate-900">Inventory</span>
          <nav className="flex flex-col gap-1">
            {items.map(({ to, label }) => (
              <NavLink key={to} to={to} className={navClass}>
                {label}
              </NavLink>
            ))}
          </nav>
          <div className="mt-auto border-t border-slate-100 pt-4">
            <p className="text-xs text-slate-500">Signed in as</p>
            <p className="text-sm font-medium text-slate-900">{username ?? '—'}</p>
            <button
              type="button"
              onClick={logout}
              className="mt-4 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Log out
            </button>
          </div>
        </div>
      </aside>
    </>
  )
}
