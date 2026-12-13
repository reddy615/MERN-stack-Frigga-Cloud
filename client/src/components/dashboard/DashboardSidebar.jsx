import { Link, NavLink, useNavigate } from 'react-router-dom'
import useAuth from '../../hooks/useAuth'

function DashboardSidebar() {
  const { logout, user } = useAuth()
  const navigate = useNavigate()

  function handleLogout() {
    logout()
    navigate('/login', { replace: true })
  }

  return (
    <>
      <aside className="hidden w-64 shrink-0 flex-col bg-slate-950 px-5 py-6 text-slate-200 lg:flex">
        <Link className="text-xl font-bold text-white" to="/dashboard">
          DevTrack
        </Link>
        <nav className="mt-10 space-y-2" aria-label="Dashboard navigation">
          <NavLink
            to="/dashboard"
            className={({ isActive }) =>
              `block rounded-lg px-3 py-2.5 font-medium ${
                isActive ? 'bg-indigo-600 text-white' : 'text-slate-300 hover:bg-slate-800'
              }`
            }
          >
            Dashboard
          </NavLink>
          <NavLink
            to="/projects"
            className={({ isActive }) =>
              `block rounded-lg px-3 py-2.5 font-medium ${
                isActive ? 'bg-indigo-600 text-white' : 'text-slate-300 hover:bg-slate-800'
              }`
            }
          >
            Projects
          </NavLink>
          <NavLink
            to="/tasks"
            className={({ isActive }) =>
              `block rounded-lg px-3 py-2.5 font-medium ${
                isActive ? 'bg-indigo-600 text-white' : 'text-slate-300 hover:bg-slate-800'
              }`
            }
          >
            Tasks
          </NavLink>
        </nav>
        <div className="mt-auto rounded-xl border border-slate-800 bg-slate-900 p-4">
          <p className="text-xs uppercase tracking-wide text-slate-500">Signed in as</p>
          <p className="mt-1 truncate font-medium text-white">{user?.name}</p>
          <p className="truncate text-xs text-slate-400">{user?.email}</p>
          <button
            type="button"
            onClick={handleLogout}
            className="mt-4 w-full rounded-lg border border-slate-700 px-3 py-2 text-sm font-medium text-slate-200 hover:border-indigo-500 hover:text-white"
          >
            Logout
          </button>
        </div>
      </aside>

      <header className="border-b border-slate-200 bg-slate-950 px-4 py-3 text-slate-200 lg:hidden">
        <div className="flex items-center justify-between">
          <Link className="font-bold text-white" to="/dashboard">
            DevTrack
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="rounded-lg border border-slate-700 px-3 py-1.5 text-sm"
          >
            Logout
          </button>
        </div>
        <nav className="mt-3 flex gap-2 overflow-x-auto" aria-label="Mobile dashboard navigation">
          <NavLink
            to="/dashboard"
            className={({ isActive }) =>
              `shrink-0 rounded-lg px-3 py-2 text-sm ${
                isActive ? 'bg-indigo-600 text-white' : 'bg-slate-900 text-slate-300'
              }`
            }
          >
            Dashboard
          </NavLink>
          <NavLink
            to="/projects"
            className={({ isActive }) =>
              `shrink-0 rounded-lg px-3 py-2 text-sm ${
                isActive ? 'bg-indigo-600 text-white' : 'bg-slate-900 text-slate-300'
              }`
            }
          >
            Projects
          </NavLink>
          <NavLink
            to="/tasks"
            className={({ isActive }) =>
              `shrink-0 rounded-lg px-3 py-2 text-sm ${
                isActive ? 'bg-indigo-600 text-white' : 'bg-slate-900 text-slate-300'
              }`
            }
          >
            Tasks
          </NavLink>
        </nav>
      </header>
    </>
  )
}

export default DashboardSidebar
