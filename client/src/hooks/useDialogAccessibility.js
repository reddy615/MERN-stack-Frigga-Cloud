import { useEffect, useRef } from 'react'

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

function useDialogAccessibility(dialogRef, { onClose, submitting = false }) {
  const onCloseRef = useRef(onClose)
  const submittingRef = useRef(submitting)

  useEffect(() => {
    onCloseRef.current = onClose
  }, [onClose])

  useEffect(() => {
    submittingRef.current = submitting
  }, [submitting])

  useEffect(() => {
    const dialog = dialogRef.current
    const previousFocus = document.activeElement

    const focusableElements = dialog?.querySelectorAll(FOCUSABLE_SELECTOR)
    const initialElement =
      dialog?.querySelector(
        '[autofocus], input:not([disabled]), textarea:not([disabled]), select:not([disabled])',
      ) || focusableElements?.[0]

    initialElement?.focus()

    function handleKeyDown(event) {
      if (event.key === 'Escape' && !submittingRef.current) {
        onCloseRef.current()
        return
      }

      if (event.key !== 'Tab' || !dialog) {
        return
      }

      const elements = Array.from(dialog.querySelectorAll(FOCUSABLE_SELECTOR))

      if (elements.length === 0) {
        event.preventDefault()
        return
      }

      const firstElement = elements[0]
      const lastElement = elements[elements.length - 1]

      if (event.shiftKey && document.activeElement === firstElement) {
        event.preventDefault()
        lastElement.focus()
      } else if (!event.shiftKey && document.activeElement === lastElement) {
        event.preventDefault()
        firstElement.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      previousFocus?.focus()
    }
  }, [dialogRef])
}

export default useDialogAccessibility
