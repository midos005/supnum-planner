/**
 * Champs de formulaire avec libellé visible, aide et erreur reliées
 * (aria-describedby / aria-invalid). Input, Textarea et Select partagent le même style.
 */
import { forwardRef } from 'react'

export const controlClass =
  'block w-full min-h-[44px] rounded-control border-0 bg-surface-2 px-4 py-2.5 text-body text-fg ring-1 ring-inset ring-transparent placeholder:text-muted/80 transition duration-fast focus:bg-surface focus:outline-none focus:ring-2 focus:ring-ring aria-[invalid=true]:ring-2 aria-[invalid=true]:ring-danger'

/** Enveloppe : libellé + contrôle + aide / erreur. */
export function Field({ id, label, hint, error, children, className = '', labelHidden = false }) {
  return (
    <div className={className}>
      {label && (
        <label htmlFor={id} className={labelHidden ? 'sr-only' : 'mb-1.5 block text-small font-semibold text-fg'}>
          {label}
        </label>
      )}
      {children}
      {error ? (
        <p id={`${id}-error`} className="mt-1.5 text-caption font-medium text-danger" role="alert">
          {error}
        </p>
      ) : (
        hint && <p id={`${id}-hint`} className="mt-1.5 text-caption text-muted">{hint}</p>
      )}
    </div>
  )
}

const describedBy = (id, hint, error) => (error ? `${id}-error` : hint ? `${id}-hint` : undefined)

export const Input = forwardRef(function Input({ id, label, hint, error, className = '', fieldClass = '', labelHidden, ...rest }, ref) {
  return (
    <Field id={id} label={label} hint={hint} error={error} className={fieldClass} labelHidden={labelHidden}>
      <input ref={ref} id={id} aria-invalid={error ? true : undefined} aria-describedby={describedBy(id, hint, error)} className={`${controlClass} ${className}`} {...rest} />
    </Field>
  )
})

export function Select({ id, label, hint, error, className = '', fieldClass = '', labelHidden, children, ...rest }) {
  return (
    <Field id={id} label={label} hint={hint} error={error} className={fieldClass} labelHidden={labelHidden}>
      <select id={id} aria-invalid={error ? true : undefined} aria-describedby={describedBy(id, hint, error)} className={`${controlClass} pe-10 ${className}`} {...rest}>
        {children}
      </select>
    </Field>
  )
}
