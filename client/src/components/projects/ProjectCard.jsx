const STATUS_STYLES = {
  active: 'bg-emerald-50 text-emerald-700',
  completed: 'bg-sky-50 text-sky-700',
  archived: 'bg-slate-100 text-slate-600',
}

function formatDate(value) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value))
}

function ProjectCard({ project, onEdit, onDelete }) {
  return (
    <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h2 className="truncate text-lg font-semibold text-slate-950">{project.name}</h2>
          <span
            className={`mt-2 inline-block rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_STYLES[project.status]}`}
          >
            {project.status}
          </span>
        </div>

        <details className="relative">
          <summary className="cursor-pointer list-none rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50">
            Actions
          </summary>
          <div className="absolute right-0 z-10 mt-2 w-32 rounded-lg border border-slate-200 bg-white p-1 shadow-lg">
            <button
              type="button"
              onClick={() => onEdit(project)}
              className="w-full rounded-md px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-100"
            >
              Edit
            </button>
            <button
              type="button"
              onClick={() => onDelete(project)}
              className="w-full rounded-md px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50"
            >
              Delete
            </button>
          </div>
        </details>
      </div>

      <p className="mt-4 min-h-10 text-sm text-slate-600">
        {project.description || 'No description provided.'}
      </p>

      <dl className="mt-5 grid gap-2 border-t border-slate-100 pt-4 text-xs text-slate-500 sm:grid-cols-2">
        <div>
          <dt className="font-medium text-slate-600">Created</dt>
          <dd>{formatDate(project.createdAt)}</dd>
        </div>
        <div>
          <dt className="font-medium text-slate-600">Updated</dt>
          <dd>{formatDate(project.updatedAt)}</dd>
        </div>
      </dl>
    </article>
  )
}

export default ProjectCard
