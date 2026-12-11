/**
 * Bouton du système de design.
 * variant : primary | secondary | soft | ghost | danger | success
 * size    : sm (40 px, réservé aux zones denses) | md (44 px) | lg (52 px) | icon (44 × 44)
 */
import { forwardRef } from 'react'
import Icon from '../components/Icon.jsx'

const VARIANTS = {
  primary: 'bg-primary text-primary-fg hover:bg-primary/90 shadow-card',
  secondary: 'bg-surface text-fg ring-1 ring-inset ring-line hover:bg-surface-2',
  soft: 'bg-primary-soft text-primary-soft-fg hover:bg-primary-soft/80',
  ghost: 'text-fg hover:bg-surface-2',
  danger: 'bg-danger text-danger-fg hover:bg-danger/90',
  'danger-soft': 'bg-danger-soft text-danger-soft-fg hover:bg-danger-soft/80',
  success: 'bg-success text-success-fg hover:bg-success/90',
}
const SIZES = {
  sm: 'min-h-[40px] px-3 text-small gap-1.5 rounded-control',
  md: 'min-h-[44px] px-4 text-small gap-2 rounded-control',
  lg: 'min-h-[52px] px-6 text-body gap-2 rounded-card',
  icon: 'h-11 w-11 rounded-full',
}

const Button = forwardRef(function Button(
  { variant = 'primary', size = 'md', icon, iconEnd, full = false, className = '', children, type = 'button', ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={`inline-flex select-none items-center justify-center font-semibold transition duration-fast ease-out active:scale-[0.97] disabled:pointer-events-none disabled:opacity-45 ${VARIANTS[variant]} ${SIZES[size]} ${full ? 'w-full' : ''} ${className}`}
      {...rest}
    >
      {icon && <Icon name={icon} size={size === 'lg' ? 20 : 18} />}
      {children}
      {iconEnd && <Icon name={iconEnd} size={18} />}
    </button>
  )
})
export default Button
