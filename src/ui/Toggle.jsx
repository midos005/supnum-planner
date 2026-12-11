/** Interrupteur (vraie case à cocher, rôle switch) avec libellé cliquable. */
export default function Toggle({ id, label, description, checked, onChange, children }) {
  return (
    <div className="rounded-control bg-surface-2 px-4 py-2">
      <label htmlFor={id} className="flex min-h-[44px] cursor-pointer items-center justify-between gap-4">
        <span>
          <span className="block text-small font-semibold">{label}</span>
          {description && <span className="block text-caption text-muted">{description}</span>}
        </span>
        <input id={id} type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" />
        <span
          aria-hidden="true"
          className="relative h-7 w-12 shrink-0 rounded-full bg-line transition duration-base peer-checked:bg-primary peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-surface-2 after:absolute after:start-1 after:top-1 after:h-5 after:w-5 after:rounded-full after:bg-white after:shadow after:transition-all after:duration-base peer-checked:after:translate-x-5 rtl:peer-checked:after:-translate-x-5"
        />
      </label>
      {checked && children && <div className="pb-2">{children}</div>}
    </div>
  )
}
