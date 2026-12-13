import useHealth from '../hooks/useHealth'

function HealthStatus() {
  const { health, error, loading } = useHealth()

  if (loading) {
    return <p className="mt-6 text-sm text-slate-500">Checking backend health...</p>
  }

  if (error) {
    return <p className="mt-6 text-sm text-red-600">{error}</p>
  }

  return (
    <p className="mt-6 text-sm text-emerald-700">
      Backend status: {health?.status ?? 'unknown'}
    </p>
  )
}

export default HealthStatus
