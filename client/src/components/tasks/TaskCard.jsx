const STATUS_STYLES = {
  todo: 'bg-slate-100 text-slate-700',
  'in-progress': 'bg-sky-50 text-sky-700',
  completed: 'bg-emerald-50 text-emerald-700',
}

const PRIORITY_STYLES = {
  low: 'bg-slate-100 text-slate-600',
  medium: 'bg-amber-50 text-amber-700',
  high: 'bg-rose-50 text-rose-700',
}

function formatDate(value) {
  if (!value) {
    return 'No due date'
  }

  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(
    new Date(value),
  )
}

function TaskCard({ task, projectName, onEdit, onDelete }) {
  return (
    <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h2 className="truncate text-lg font-semibold text-slate-950">{task.title}</h2>
          <p className="mt-1 text-sm text-slate-500">{projectName}</p>
        </div>
        <details className="relative">
          <summary className="cursor-pointer list-none rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700">
            Actions
          </summary>
          <div className="absolute right-0 z-10 mt-2 w-32 rounded-lg border border-slate-200 bg-white p-1 shadow-lg">
            <button
              type="button"
              onClick={() => onEdit(task)}
              className="w-full rounded-md px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-100"
            >
              Edit
            </button>
            <button
              type="button"
              onClick={() => onDelete(task)}
              className="w-full rounded-md px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50"
            >
              Delete
            </button>
          </div>
        </details>
      </div>

      <p className="mt-4 min-h-10 text-sm text-slate-600">
        {task.description || 'No description provided.'}
      </p>

      <div className="mt-4 flex flex-wrap gap-2">
        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_STYLES[task.status]}`}>
          {task.status}
        </span>
        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${PRIORITY_STYLES[task.priority]}`}>
          {task.priority} priority
        </span>
      </div>

      <p className="mt-5 border-t border-slate-100 pt-4 text-xs text-slate-500">
        Due: <span className="font-medium text-slate-700">{formatDate(task.dueDate)}</span>
      </p>
    </article>
  )
}

export default TaskCard
