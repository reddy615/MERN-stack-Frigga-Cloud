import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import ConfirmDeleteDialog from '../components/projects/ConfirmDeleteDialog'
import ProjectCard from '../components/projects/ProjectCard'
import ProjectFormModal from '../components/projects/ProjectFormModal'
import {
  createProject,
  deleteProject,
  getApiErrorMessage,
  getProjects,
  updateProject,
} from '../services/api'
import useAuth from '../hooks/useAuth'

function ProjectsPage() {
  const { logout } = useAuth()
  const navigate = useNavigate()
  const [projects, setProjects] = useState([])
  const [searchInput, setSearchInput] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [status, setStatus] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [formProject, setFormProject] = useState(null)
  const [formOpen, setFormOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const [actionError, setActionError] = useState('')

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim())
    }, 400)

    return () => window.clearTimeout(timeout)
  }, [searchInput])

  const loadProjects = useCallback(async () => {
    setLoading(true)
    setError('')

    try {
      const response = await getProjects({
        search: debouncedSearch,
        status,
      })
      setProjects(response)
    } catch (requestError) {
      if (requestError.response?.status === 401) {
        logout()
        navigate('/login', { replace: true })
        return
      }

      setError(getApiErrorMessage(requestError, 'Unable to load projects'))
    } finally {
      setLoading(false)
    }
  }, [debouncedSearch, logout, navigate, status])

  useEffect(() => {
    loadProjects()
  }, [loadProjects])

  const projectCountLabel = useMemo(() => {
    if (projects.length === 0) {
      return 'No projects'
    }

    return `${projects.length} ${projects.length === 1 ? 'project' : 'projects'}`
  }, [projects])

  function openCreate() {
    setFormProject(null)
    setFormOpen(true)
  }

  function openEdit(project) {
    setFormProject(project)
    setFormOpen(true)
  }

  function openDelete(project) {
    setActionError('')
    setDeleteTarget(project)
  }

  async function handleFormSubmit(values) {
    setSubmitting(true)
    setActionError('')

    try {
      if (formProject) {
        await updateProject(formProject._id, values)
      } else {
        await createProject(values)
      }

      setFormOpen(false)
      setFormProject(null)
      await loadProjects()
    } catch (requestError) {
      if (requestError.response?.status === 401) {
        logout()
        navigate('/login', { replace: true })
      }

      throw requestError
    } finally {
      setSubmitting(false)
    }
  }

  async function handleDelete() {
    setDeleting(true)
    setActionError('')

    try {
      await deleteProject(deleteTarget._id)
      setDeleteTarget(null)
      await loadProjects()
    } catch (requestError) {
      if (requestError.response?.status === 401) {
        logout()
        navigate('/login', { replace: true })
        return
      }

      setActionError(getApiErrorMessage(requestError, 'Unable to delete the project'))
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="space-y-6">
      <section className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium uppercase tracking-wide text-indigo-600">
            Projects
          </p>
          <h1 className="mt-2 text-3xl font-bold text-slate-950">Manage projects</h1>
          <p className="mt-2 text-slate-600">
            Organize work into focused project spaces.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="rounded-lg bg-indigo-600 px-4 py-2.5 font-medium text-white hover:bg-indigo-700"
        >
          Create project
        </button>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="flex-1">
            <label className="sr-only" htmlFor="project-search">
              Search projects
            </label>
            <input
              id="project-search"
              type="search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search name or description..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            />
          </div>
          <div>
            <label className="sr-only" htmlFor="project-status-filter">
              Filter projects by status
            </label>
            <select
              id="project-status-filter"
              value={status}
              onChange={(event) => setStatus(event.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 sm:w-44"
            >
              <option value="">All statuses</option>
              <option value="active">Active</option>
              <option value="completed">Completed</option>
              <option value="archived">Archived</option>
            </select>
          </div>
        </div>
      </section>

      {actionError && (
        <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {actionError}
        </p>
      )}

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3" aria-busy="true">
          {[1, 2, 3].map((item) => (
            <div key={item} className="h-56 animate-pulse rounded-xl bg-slate-200" />
          ))}
        </div>
      ) : error ? (
        <section className="rounded-xl border border-red-200 bg-white p-8 text-center shadow-sm">
          <h2 className="text-lg font-semibold text-slate-950">Projects unavailable</h2>
          <p role="alert" className="mt-2 text-sm text-red-600">{error}</p>
          <button
            type="button"
            onClick={loadProjects}
            className="mt-5 rounded-lg bg-indigo-600 px-4 py-2 font-medium text-white"
          >
            Retry
          </button>
        </section>
      ) : (
        <>
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-slate-600">{projectCountLabel}</p>
          </div>

          {projects.length === 0 ? (
            <section className="rounded-xl border border-slate-200 bg-white p-10 text-center shadow-sm">
              <h2 className="text-lg font-semibold text-slate-950">
                {debouncedSearch || status ? 'No matching projects' : 'No projects yet'}
              </h2>
              <p className="mt-2 text-sm text-slate-600">
                {debouncedSearch || status
                  ? 'Try changing the search or status filter.'
                  : 'Create your first project to start organizing work.'}
              </p>
            </section>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {projects.map((project) => (
                <ProjectCard
                  key={project._id}
                  project={project}
                  onEdit={openEdit}
                  onDelete={openDelete}
                />
              ))}
            </div>
          )}
        </>
      )}

      {formOpen && (
        <ProjectFormModal
          project={formProject}
          submitting={submitting}
          onClose={() => {
            if (!submitting) {
              setFormOpen(false)
              setFormProject(null)
            }
          }}
          onSubmit={handleFormSubmit}
        />
      )}

      {deleteTarget && (
        <ConfirmDeleteDialog
          project={deleteTarget}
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

export default ProjectsPage
