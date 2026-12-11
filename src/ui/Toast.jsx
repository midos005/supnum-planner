/**
 * Toasts de confirmation (aria-live), avec action facultative (« Annuler »).
 * useToast().show({ message, action: { label, onClick }, tone })
 */
import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react'
import Icon from '../components/Icon.jsx'

const ToastContext = createContext({ show: () => {} })
export const useToast = () => useContext(ToastContext)

export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null)
  const timer = useRef(null)

  const hide = useCallback(() => setToast(null), [])
  const show = useCallback((t) => {
    clearTimeout(timer.current)
    const id = Date.now()
    setToast({ ...t, id })
    timer.current = setTimeout(() => setToast((cur) => (cur?.id === id ? null : cur)), t.action ? 6000 : 3500)
  }, [])
  const value = useMemo(() => ({ show, hide }), [show, hide])

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-[60] flex justify-center px-4">
        {toast && (
          <div key={toast.id} role="status" className="pointer-events-auto flex w-full max-w-md animate-sheet-up items-center gap-3 rounded-card bg-fg py-2 pe-2 ps-4 text-bg shadow-float">
            <Icon name={toast.tone === 'warn' ? 'alert' : 'circle-check'} size={20} />
            <p className="min-w-0 flex-1 py-1.5 text-small font-medium">{toast.message}</p>
            {toast.action && (
              <button
                type="button"
                onClick={() => { toast.action.onClick(); hide() }}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-control px-3 text-small font-bold text-primary-soft hover:bg-white/10"
              >
                <Icon name="undo" size={16} />
                {toast.action.label}
              </button>
            )}
          </div>
        )}
      </div>
    </ToastContext.Provider>
  )
}
