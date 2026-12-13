import { useRef } from 'react'
import useDialogAccessibility from '../../hooks/useDialogAccessibility'

function ConfirmDeleteDialog({ project, deleting, error, onCancel, onConfirm }) {
  const dialogRef = useRef(null)
  useDialogAccessibility(dialogRef, { onClose: onCancel, submitting: deleting })

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
      role="presentation"
    >
      <section
        ref={dialogRef}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="delete-project-title"
        aria-describedby="delete-project-description"
        className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"
      >
        <h2 id="delete-project-title" className="text-xl font-bold text-slate-950">
          Delete project?
        </h2>
        <p id="delete-project-description" className="mt-2 text-sm text-slate-600">
          This permanently deletes <strong>{project.name}</strong> and cannot be undone.
        </p>
        {error && (
          <p role="alert" className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        )}
        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            disabled={deleting}
            className="rounded-lg border border-slate-300 px-4 py-2 font-medium text-slate-700"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={deleting}
            className="rounded-lg bg-red-600 px-4 py-2 font-medium text-white hover:bg-red-700 disabled:opacity-60"
          >
            {deleting ? 'Deleting...' : 'Delete project'}
          </button>
        </div>
      </section>
    </div>
  )
}

export default ConfirmDeleteDialog
