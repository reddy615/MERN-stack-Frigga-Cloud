import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import useDialogAccessibility from '../../hooks/useDialogAccessibility'
import { getApiErrorMessage } from '../../services/api'

function toDateInput(value) {
  if (!value) {
    return ''
  }

  return new Date(value).toISOString().slice(0, 10)
}

function TaskFormModal({
  task,
  projects,
  defaultProjectId,
  submitting,
  onClose,
  onSubmit,
}) {
  const dialogRef = useRef(null)
  const [form, setForm] = useState({
    title: '',
    description: '',
    projectId: defaultProjectId || '',
    status: 'todo',
    priority: 'medium',
    dueDate: '',
  })
  const [errors, setErrors] = useState({})
  const [apiError, setApiError] = useState('')

  useDialogAccessibility(dialogRef, { onClose, submitting })

  useEffect(() => {
    setForm(
      task
        ? {
            title: task.title,
            description: task.description || '',
            projectId: task.project,
            status: task.status,
            priority: task.priority,
            dueDate: toDateInput(task.dueDate),
          }
        : {
            title: '',
            description: '',
            projectId: defaultProjectId || '',
            status: 'todo',
            priority: 'medium',
            dueDate: '',
          },
    )
  }, [task, defaultProjectId])

  function updateField(event) {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setErrors({})
    setApiError('')

    const nextErrors = {}

    if (!form.title.trim()) {
      nextErrors.title = 'Task title is required'
    }

    if (!task && !form.projectId) {
      nextErrors.projectId = 'Select a project'
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      return
    }

    try {
      await onSubmit({
        title: form.title.trim(),
        description: form.description.trim(),
        projectId: form.projectId,
        status: form.status,
        priority: form.priority,
        dueDate: form.dueDate || null,
      })
    } catch (error) {
      setApiError(getApiErrorMessage(error, 'Unable to save the task'))
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !submitting) {
          onClose()
        }
      }}
    >
      <section
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="task-form-title"
        aria-describedby="task-form-description"
        className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="task-form-title" className="text-xl font-bold text-slate-950">
              {task ? 'Edit task' : 'Create task'}
            </h2>
            <p id="task-form-description" className="mt-1 text-sm text-slate-600">
              {task ? 'Update task details.' : 'Add work to a project.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close task form"
            className="rounded-lg px-2 py-1 text-slate-500 hover:bg-slate-100"
          >
            ×
          </button>
        </div>

        <form className="mt-6 space-y-5" onSubmit={handleSubmit} noValidate>
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700" htmlFor="task-title">
              Task title
            </label>
            <input
              id="task-title"
              name="title"
              value={form.title}
              onChange={updateField}
              aria-invalid={Boolean(errors.title)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            />
            {errors.title && <p role="alert" className="mt-1 text-sm text-red-600">{errors.title}</p>}
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700" htmlFor="task-description">
              Description
            </label>
            <textarea
              id="task-description"
              name="description"
              value={form.description}
              onChange={updateField}
              rows="4"
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            />
          </div>

          {!task && (
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700" htmlFor="task-project">
                Project
              </label>
              <select
                id="task-project"
                name="projectId"
                value={form.projectId}
                onChange={updateField}
                aria-invalid={Boolean(errors.projectId)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              >
                <option value="">Select a project</option>
                {projects.map((project) => (
                  <option key={project._id} value={project._id}>
                    {project.name}
                  </option>
                ))}
              </select>
              {errors.projectId && (
                <p role="alert" className="mt-1 text-sm text-red-600">{errors.projectId}</p>
              )}
              {projects.length === 0 && (
                <p className="mt-2 text-sm text-slate-600">
                  Create a project before adding tasks.{' '}
                  <Link
                    className="font-medium text-indigo-600 hover:text-indigo-700"
                    to="/projects"
                    onClick={onClose}
                  >
                    Go to projects
                  </Link>
                </p>
              )}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700" htmlFor="task-status">
                Status
              </label>
              <select
                id="task-status"
                name="status"
                value={form.status}
                onChange={updateField}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              >
                <option value="todo">To-do</option>
                <option value="in-progress">In progress</option>
                <option value="completed">Completed</option>
              </select>
            </div>
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700" htmlFor="task-priority">
                Priority
              </label>
              <select
                id="task-priority"
                name="priority"
                value={form.priority}
                onChange={updateField}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700" htmlFor="task-due-date">
              Due date
            </label>
            <input
              id="task-due-date"
              name="dueDate"
              type="date"
              value={form.dueDate}
              onChange={updateField}
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            />
          </div>

          {apiError && (
            <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
              {apiError}
            </p>
          )}

          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="rounded-lg border border-slate-300 px-4 py-2 font-medium text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-indigo-600 px-4 py-2 font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {submitting ? 'Saving...' : task ? 'Save changes' : 'Create task'}
            </button>
          </div>
        </form>
      </section>
    </div>
  )
}

export default TaskFormModal
