import { Link } from 'react-router-dom'

function NotFoundPage() {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-8 text-center shadow-sm">
      <h1 className="text-2xl font-bold text-slate-950">Page not found</h1>
      <Link className="mt-4 inline-block text-indigo-600 hover:text-indigo-700" to="/">
        Return home
      </Link>
    </section>
  )
}

export default NotFoundPage
