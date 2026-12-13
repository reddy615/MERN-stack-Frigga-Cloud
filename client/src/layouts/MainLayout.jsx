import { Link, Outlet } from 'react-router-dom'
import DashboardSidebar from '../components/dashboard/DashboardSidebar'
import useAuth from '../hooks/useAuth'

function PublicHeader() {
  return (
    <div className="min-h-screen">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center px-6 py-4">
          <Link className="text-lg font-semibold text-slate-900" to="/">
            DevTrack
          </Link>
          <nav className="ml-auto flex items-center gap-4 text-sm" aria-label="Main navigation">
            <Link className="text-slate-700 hover:text-indigo-600" to="/login">
              Login
            </Link>
            <Link
              className="rounded-lg bg-indigo-600 px-3 py-1.5 font-medium text-white hover:bg-indigo-700"
              to="/register"
            >
              Register
            </Link>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-6 py-10">
        <Outlet />
      </main>
    </div>
  )
}

function MainLayout() {
  const { isAuthenticated } = useAuth()

  if (!isAuthenticated) {
    return <PublicHeader />
  }

  return (
    <div className="min-h-screen bg-slate-100 lg:flex">
      <DashboardSidebar />
      <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <div className="mx-auto max-w-7xl">
          <Outlet />
        </div>
      </main>
    </div>
  )
}

export default MainLayout
