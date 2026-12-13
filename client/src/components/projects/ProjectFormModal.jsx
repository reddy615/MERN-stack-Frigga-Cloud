import { useEffect, useRef, useState } from 'react'
import useDialogAccessibility from '../../hooks/useDialogAccessibility'
import { getApiErrorMessage } from '../../services/api'

const EMPTY_FORM = {
  name: '',
  description: '',
  status: 'active',
}

function ProjectFormModal({ project, submitting, onClose, onSubmit }) {
  const dialogRef = useRef(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [validationError, setValidationError] = useState('')
  const [apiError, setApiError] = useState('')

  useDialogAccessibility(dialogRef, { onClose, submitting })

  useEffect(() => {
    setForm(
      project
        ? {
            name: project.name,
            description: project.description || '',
            status: project.status,
          }
        : EMPTY_FORM,
    )
  }, [project])

  function updateField(event) {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setValidationError('')
    setApiError('')

    if (!form.name.trim()) {
      setValidationError('Project name is required')
      return
    }

    try {
      await onSubmit({
        name: form.name.trim(),
        description: form.description.trim(),
        status: form.status,
      })
    } catch (error) {
      setApiError(getApiErrorMessage(error, 'Unable to save the project'))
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
        aria-labelledby="project-form-title"
        aria-describedby="project-form-description"
        className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="project-form-title" className="text-xl font-bold text-slate-950">
              {project ? 'Edit project' : 'Create project'}
            </h2>
            <p id="project-form-description" className="mt-1 text-sm text-slate-600">
              {project ? 'Update project details.' : 'Add a project to your workspace.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close project form"
            className="rounded-lg px-2 py-1 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
          >
            ×
          </button>
        </div>

        <form className="mt-6 space-y-5" onSubmit={handleSubmit} noValidate>
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700" htmlFor="project-name">
              Project name
            </label>
            <input
              id="project-name"
              name="name"
              value={form.name}
              onChange={updateField}
              aria-invalid={Boolean(validationError)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            />
            {validationError && (
              <p role="alert" className="mt-1 text-sm text-red-600">
                {validationError}
              </p>
            )}
          </div>

          <div>
            <label
              className="mb-2 block text-sm font-medium text-slate-700"
              htmlFor="project-description"
            >
              Description
            </label>
            <textarea
              id="project-description"
              name="description"
              value={form.description}
              onChange={updateField}
              rows="4"
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700" htmlFor="project-status">
              Status
            </label>
            <select
              id="project-status"
              name="status"
              value={form.status}
              onChange={updateField}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            >
              <option value="active">Active</option>
              <option value="completed">Completed</option>
              <option value="archived">Archived</option>
            </select>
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
              className="rounded-lg border border-slate-300 px-4 py-2 font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-indigo-600 px-4 py-2 font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {submitting ? 'Saving...' : project ? 'Save changes' : 'Create project'}
            </button>
          </div>
        </form>
      </section>
    </div>
  )
}

export default ProjectFormModal
