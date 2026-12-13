import HealthStatus from '../components/HealthStatus'

function HomePage() {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-8 shadow-sm">
      <p className="text-sm font-medium uppercase tracking-wide text-indigo-600">
        Developer Task & Issue Management
      </p>
      <h1 className="mt-3 text-3xl font-bold text-slate-950">
        DevTrack project initialized
      </h1>
      <p className="mt-3 max-w-2xl text-slate-600">
        The React frontend and Express backend are ready for feature development.
      </p>
      <HealthStatus />
    </section>
  )
}

export default HomePage
