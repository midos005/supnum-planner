/**
 * Panneau modal : monte du bas sur mobile, centré sur grand écran.
 * Rendu dans <body>, focus piégé, Échap pour fermer, focus rendu à la fermeture.
 */
import { useEffect, useId, useRef } from 'react'
import { createPortal } from 'react-dom'
import { useI18n } from '../i18n/I18nContext.jsx'
import Icon from '../components/Icon.jsx'

export default function Sheet({ open = true, title, description, onClose, children, footer, role = 'dialog', initialFocus }) {
  const { t } = useI18n()
  const id = useId()
  const ref = useRef(null)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  useEffect(() => {
    if (!open) return
    const previous = document.activeElement
    const root = ref.current
    const first = (initialFocus?.current) || root.querySelector('[data-autofocus]') || root.querySelector('button, [href], input, select, textarea')
    first?.focus()
    const onKey = (e) => {
      if (e.key === 'Escape') onCloseRef.current?.()
      if (e.key !== 'Tab') return
      const items = [...root.querySelectorAll('button:not([disabled]), [href], input:not([disabled]), select, textarea, summary')].filter((el) => el.offsetParent !== null)
      if (!items.length) return
      const a = items[0]
      const z = items[items.length - 1]
      if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus() }
      else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus() }
    }
    document.addEventListener('keydown', onKey)
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = overflow
      previous?.focus?.()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  if (!open) return null
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6">
      <div className="absolute inset-0 animate-fade-in bg-slate-950/55 backdrop-blur-[2px]" onClick={onClose} aria-hidden="true" />
      <div
        ref={ref}
        role={role}
        aria-modal="true"
        aria-labelledby={`${id}-t`}
        aria-describedby={description ? `${id}-d` : undefined}
        className="relative flex max-h-[90dvh] w-full max-w-lg animate-sheet-up flex-col rounded-t-sheet bg-surface shadow-float ring-1 ring-line sm:rounded-sheet"
      >
        <div className="mx-auto mt-2.5 h-1.5 w-10 rounded-full bg-line sm:hidden" aria-hidden="true" />
        <div className="flex items-start gap-3 px-5 pb-2 pt-3 sm:pt-5">
          <div className="min-w-0 flex-1">
            <h2 id={`${id}-t`} className="text-title">{title}</h2>
            {description && <p id={`${id}-d`} className="mt-1 text-small text-muted">{description}</p>}
          </div>
          {onClose && (
            <button type="button" onClick={onClose} className="-me-2 -mt-1 inline-flex h-11 w-11 items-center justify-center rounded-full text-muted hover:bg-surface-2 hover:text-fg" aria-label={t('common.close')}>
              <Icon name="close" />
            </button>
          )}
        </div>
        <div className="overflow-y-auto px-5 pb-4">{children}</div>
        {footer && <div className="border-t border-line px-5 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-3">{footer}</div>}
        {!footer && <div className="pb-[env(safe-area-inset-bottom)]" />}
      </div>
    </div>,
    document.body,
  )
}

/** Confirmation (remplace window.confirm) construite sur Sheet. */
export function ConfirmSheet({ open, title, body, confirmLabel, cancelLabel, danger = false, onConfirm, onCancel }) {
  const cancelRef = useRef(null)
  return (
    <Sheet
      open={open}
      role="alertdialog"
      title={title}
      description={body}
      onClose={onCancel}
      initialFocus={cancelRef}
      footer={
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button ref={cancelRef} type="button" onClick={onCancel} className="min-h-[44px] rounded-control px-4 text-small font-semibold hover:bg-surface-2">
            {cancelLabel}
          </button>
          <button type="button" onClick={onConfirm} className={`min-h-[44px] rounded-control px-4 text-small font-semibold ${danger ? 'bg-danger text-danger-fg' : 'bg-primary text-primary-fg'}`}>
            {confirmLabel}
          </button>
        </div>
      }
    />
  )
}
