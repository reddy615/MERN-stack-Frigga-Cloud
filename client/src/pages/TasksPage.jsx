import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import ConfirmDeleteTaskDialog from '../components/tasks/ConfirmDeleteTaskDialog'
import TaskCard from '../components/tasks/TaskCard'
import TaskFormModal from '../components/tasks/TaskFormModal'
import useAuth from '../hooks/useAuth'
import {
  createTask,
  deleteTask,
  getApiErrorMessage,
  getProjects,
  getTasks,
  updateTask,
} from '../services/api'

function TasksPage() {
  const { logout } = useAuth()
  const navigate = useNavigate()
  const [projects, setProjects] = useState([])
  const [selectedProjectId, setSelectedProjectId] = useState('')
  const [tasks, setTasks] = useState([])
  const [searchInput, setSearchInput] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [status, setStatus] = useState('')
  const [priority, setPriority] = useState('')
  const [loadingProjects, setLoadingProjects] = useState(true)
  const [loadingTasks, setLoadingTasks] = useState(false)
  const [error, setError] = useState('')
  const [formTask, setFormTask] = useState(null)
  const [formOpen, setFormOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const [actionError, setActionError] = useState('')
  const [notice, setNotice] = useState('')

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim())
    }, 400)

    return () => window.clearTimeout(timeout)
  }, [searchInput])

  const handleUnauthorized = useCallback(
    async (requestError) => {
      if (requestError.response?.status === 401) {
        logout()
        navigate('/login', { replace: true })
        return true
      }

      return false
    },
    [logout, navigate],
  )

  const loadProjects = useCallback(async () => {
    setLoadingProjects(true)
    setError('')

    try {
      const response = await getProjects()
      setProjects(response)

      setSelectedProjectId((current) => current || response[0]?._id || '')
    } catch (requestError) {
      if (!(await handleUnauthorized(requestError))) {
        setError(getApiErrorMessage(requestError, 'Unable to load projects'))
      }
    } finally {
      setLoadingProjects(false)
    }
  }, [handleUnauthorized])

  useEffect(() => {
    loadProjects()
  }, [loadProjects])

  const loadTasks = useCallback(async (projectId = selectedProjectId) => {
    if (!projectId) {
      setTasks([])
      setLoadingTasks(false)
      return
    }

    setLoadingTasks(true)
    setError('')

    try {
      const response = await getTasks(projectId, {
        search: debouncedSearch,
        status,
        priority,
      })
      setTasks(response)
    } catch (requestError) {
      if (!(await handleUnauthorized(requestError))) {
        setError(getApiErrorMessage(requestError, 'Unable to load tasks'))
      }
    } finally {
      setLoadingTasks(false)
    }
  }, [debouncedSearch, handleUnauthorized, priority, selectedProjectId, status])

  useEffect(() => {
    loadTasks()
  }, [loadTasks])

  const selectedProject = useMemo(
    () => projects.find((project) => project._id === selectedProjectId),
    [projects, selectedProjectId],
  )

  function openCreate() {
    setFormTask(null)
    setFormOpen(true)
  }

  function openEdit(task) {
    setFormTask(task)
    setFormOpen(true)
  }

  async function handleFormSubmit(values) {
    setSubmitting(true)
    setActionError('')
    setNotice('')

    try {
      if (formTask) {
        await updateTask(formTask._id, {
          title: values.title,
          description: values.description,
          status: values.status,
          priority: values.priority,
          dueDate: values.dueDate,
        })
        setNotice('Task updated successfully')
      } else {
        await createTask(values.projectId, {
          title: values.title,
          description: values.description,
          status: values.status,
          priority: values.priority,
          dueDate: values.dueDate,
        })
        setSelectedProjectId(values.projectId)
        setNotice('Task created successfully')
      }

      setFormOpen(false)
      setFormTask(null)
      await loadTasks(formTask ? selectedProjectId : values.projectId)
    } catch (requestError) {
      if (await handleUnauthorized(requestError)) {
        return
      }

      throw requestError
    } finally {
      setSubmitting(false)
    }
  }

  async function handleDelete() {
    setDeleting(true)
    setActionError('')
    setNotice('')

    try {
      await deleteTask(deleteTarget._id)
      setDeleteTarget(null)
      setNotice('Task deleted successfully')
      await loadTasks()
    } catch (requestError) {
      if (await handleUnauthorized(requestError)) {
        return
      }

      setActionError(getApiErrorMessage(requestError, 'Unable to delete the task'))
    } finally {
      setDeleting(false)
    }
  }

  const noProjects = !loadingProjects && projects.length === 0

  return (
    <div className="space-y-6">
      <section className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium uppercase tracking-wide text-indigo-600">Tasks</p>
          <h1 className="mt-2 text-3xl font-bold text-slate-950">Manage tasks</h1>
          <p className="mt-2 text-slate-600">Plan and track work inside your projects.</p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          disabled={loadingProjects}
          className="rounded-lg bg-indigo-600 px-4 py-2.5 font-medium text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          Create task
        </button>
      </section>

      {notice && (
        <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          {notice}
        </p>
      )}

      {actionError && (
        <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {actionError}
        </p>
      )}

      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          <div>
            <label className="sr-only" htmlFor="task-project-filter">Project</label>
            <select
              id="task-project-filter"
              value={selectedProjectId}
              onChange={(event) => setSelectedProjectId(event.target.value)}
              disabled={loadingProjects}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            >
              {projects.length === 0 && <option value="">No projects available</option>}
              {projects.map((project) => (
                <option key={project._id} value={project._id}>{project.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="sr-only" htmlFor="task-search">Search tasks</label>
            <input
              id="task-search"
              type="search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search title or description..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            />
          </div>
          <div>
            <label className="sr-only" htmlFor="task-status-filter">Status</label>
            <select
              id="task-status-filter"
              value={status}
              onChange={(event) => setStatus(event.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            >
              <option value="">All statuses</option>
              <option value="todo">To-do</option>
              <option value="in-progress">In progress</option>
              <option value="completed">Completed</option>
            </select>
          </div>
          <div>
            <label className="sr-only" htmlFor="task-priority-filter">Priority</label>
            <select
              id="task-priority-filter"
              value={priority}
              onChange={(event) => setPriority(event.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            >
              <option value="">All priorities</option>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </div>
        </div>
      </section>

      {loadingProjects || loadingTasks ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3" aria-busy="true">
          {[1, 2, 3].map((item) => (
            <div key={item} className="h-64 animate-pulse rounded-xl bg-slate-200" />
          ))}
        </div>
      ) : error ? (
        <section className="rounded-xl border border-red-200 bg-white p-8 text-center shadow-sm">
          <h2 className="text-lg font-semibold text-slate-950">Tasks unavailable</h2>
          <p role="alert" className="mt-2 text-sm text-red-600">{error}</p>
          <button
            type="button"
            onClick={selectedProjectId ? loadTasks : loadProjects}
            className="mt-5 rounded-lg bg-indigo-600 px-4 py-2 font-medium text-white"
          >
            Retry
          </button>
        </section>
      ) : noProjects ? (
        <section className="rounded-xl border border-slate-200 bg-white p-10 text-center shadow-sm">
          <h2 className="text-lg font-semibold text-slate-950">Create a project first</h2>
          <p className="mt-2 text-sm text-slate-600">
            Tasks belong to projects. Add a project before creating tasks.
          </p>
        </section>
      ) : tasks.length === 0 ? (
        <section className="rounded-xl border border-slate-200 bg-white p-10 text-center shadow-sm">
          <h2 className="text-lg font-semibold text-slate-950">
            {debouncedSearch || status || priority ? 'No matching tasks' : 'No tasks yet'}
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            {debouncedSearch || status || priority
              ? 'Try changing the search or filters.'
              : `Create the first task for ${selectedProject?.name || 'this project'}.`}
          </p>
        </section>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {tasks.map((task) => (
            <TaskCard
              key={task._id}
              task={task}
              projectName={selectedProject?.name || 'Project'}
              onEdit={openEdit}
              onDelete={(target) => {
                setActionError('')
                setDeleteTarget(target)
              }}
            />
          ))}
        </div>
      )}

      {formOpen && (
        <TaskFormModal
          task={formTask}
          projects={projects}
          defaultProjectId={selectedProjectId}
          submitting={submitting}
          onClose={() => {
            if (!submitting) {
              setFormOpen(false)
              setFormTask(null)
            }
          }}
          onSubmit={handleFormSubmit}
        />
      )}

      {deleteTarget && (
        <ConfirmDeleteTaskDialog
          task={deleteTarget}
          deleting={deleting}
          error={actionError}
          onCancel={() => {
            if (!deleting) {
              setActionError('')
              setDeleteTarget(null)
            }
          }}
          onConfirm={handleDelete}
        />
      )}
    </div>
  )
}

export default TasksPage
