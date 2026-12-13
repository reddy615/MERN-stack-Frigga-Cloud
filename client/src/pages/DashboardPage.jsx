import { lazy, Suspense, useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import StatCard from '../components/dashboard/StatCard'
import useAuth from '../hooks/useAuth'
import { getApiErrorMessage, getDashboardStats } from '../services/api'

const DistributionChart = lazy(
  () => import('../components/dashboard/DistributionChart'),
)

function DashboardPage() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadStats = useCallback(async () => {
    setLoading(true)
    setError('')

    try {
      const response = await getDashboardStats()
      setStats(response)
    } catch (requestError) {
      if (requestError.response?.status === 401) {
        logout()
        navigate('/login', { replace: true })
        return
      }

      setError(getApiErrorMessage(requestError, 'Unable to load dashboard statistics'))
    } finally {
      setLoading(false)
    }
  }, [logout, navigate])

  useEffect(() => {
    loadStats()
  }, [loadStats])

  if (loading) {
    return (
      <div className="space-y-6" aria-busy="true" aria-label="Loading dashboard">
        <div className="h-24 animate-pulse rounded-xl bg-slate-200" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[1, 2, 3, 4].map((item) => (
            <div key={item} className="h-28 animate-pulse rounded-xl bg-slate-200" />
          ))}
        </div>
        <div className="h-80 animate-pulse rounded-xl bg-slate-200" />
      </div>
    )
  }

  if (error) {
    return (
      <section className="rounded-xl border border-red-200 bg-white p-8 text-center shadow-sm">
        <h1 className="text-xl font-semibold text-slate-950">Dashboard unavailable</h1>
        <p role="alert" className="mt-2 text-sm text-red-600">{error}</p>
        <button
          type="button"
          onClick={loadStats}
          className="mt-5 rounded-lg bg-indigo-600 px-4 py-2 font-medium text-white hover:bg-indigo-700"
        >
          Retry
        </button>
      </section>
    )
  }

  const projectStats = stats.projects
  const taskStats = stats.tasks
  const isEmpty = projectStats.totalProjects === 0 && taskStats.totalTasks === 0

  const projectData = [
    { label: 'Active', value: projectStats.activeProjects },
    { label: 'Completed', value: projectStats.completedProjects },
    { label: 'Archived', value: projectStats.archivedProjects },
  ]
  const taskStatusData = [
    { label: 'To-do', value: taskStats.todoTasks },
    { label: 'In progress', value: taskStats.inProgressTasks },
    { label: 'Completed', value: taskStats.completedTasks },
  ]
  const priorityData = [
    { label: 'Low', value: taskStats.lowPriorityTasks },
    { label: 'Medium', value: taskStats.mediumPriorityTasks },
    { label: 'High', value: taskStats.highPriorityTasks },
  ]

  return (
    <div className="space-y-8">
      <section>
        <p className="text-sm font-medium uppercase tracking-wide text-indigo-600">
          Dashboard
        </p>
        <h1 className="mt-2 text-3xl font-bold text-slate-950">
          Welcome back, {user?.name}
        </h1>
        <p className="mt-2 text-slate-600">
          A live overview of your projects, tasks, priorities and deadlines.
        </p>
      </section>

      {taskStats.overdueTasks > 0 && (
        <section
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-5 py-4 text-rose-800"
        >
          <p className="font-semibold">
            {taskStats.overdueTasks} overdue {taskStats.overdueTasks === 1 ? 'task' : 'tasks'}
          </p>
          <p className="mt-1 text-sm">Review overdue work and update its due date or status.</p>
        </section>
      )}

      {isEmpty && (
        <section className="rounded-xl border border-slate-200 bg-white p-6 text-center shadow-sm">
          <h2 className="font-semibold text-slate-950">Your workspace is ready</h2>
          <p className="mt-2 text-sm text-slate-600">
            Create a project and add tasks to start seeing dashboard insights.
          </p>
        </section>
      )}

      <section id="project-overview" aria-labelledby="project-stats-heading">
        <h2 id="project-stats-heading" className="text-lg font-semibold text-slate-950">
          Project overview
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label="Total projects" value={projectStats.totalProjects} accent="indigo" />
          <StatCard label="Active projects" value={projectStats.activeProjects} accent="emerald" />
          <StatCard label="Completed projects" value={projectStats.completedProjects} accent="sky" />
          <StatCard label="Archived projects" value={projectStats.archivedProjects} accent="amber" />
        </div>
      </section>

      <section id="task-overview" aria-labelledby="task-stats-heading">
        <h2 id="task-stats-heading" className="text-lg font-semibold text-slate-950">
          Task overview
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label="Total tasks" value={taskStats.totalTasks} accent="indigo" />
          <StatCard label="To-do tasks" value={taskStats.todoTasks} accent="amber" />
          <StatCard label="In-progress tasks" value={taskStats.inProgressTasks} accent="sky" />
          <StatCard label="Completed tasks" value={taskStats.completedTasks} accent="emerald" />
        </div>
      </section>

      <section aria-labelledby="deadline-heading">
        <h2 id="deadline-heading" className="text-lg font-semibold text-slate-950">
          Deadlines
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <StatCard label="Overdue tasks" value={taskStats.overdueTasks} accent="rose" />
          <StatCard label="Due within 7 days" value={taskStats.dueSoonTasks} accent="amber" />
        </div>
      </section>

      <Suspense
        fallback={
          <div className="h-80 animate-pulse rounded-xl bg-slate-200" />
        }
      >
        <section className="grid gap-6 xl:grid-cols-2" aria-label="Dashboard charts">
          <DistributionChart
            title="Tasks by status"
            data={taskStatusData}
            ariaLabel="Task status distribution chart"
          />
          <DistributionChart
            title="Tasks by priority"
            data={priorityData}
            type="bar"
            ariaLabel="Task priority distribution chart"
          />
          <div className="xl:col-span-2">
            <DistributionChart
              title="Project status distribution"
              data={projectData}
              ariaLabel="Project status distribution chart"
            />
          </div>
        </section>
      </Suspense>
    </div>
  )
}

export default DashboardPage
