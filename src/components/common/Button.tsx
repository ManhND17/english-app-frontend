import { ButtonHTMLAttributes, ReactNode, forwardRef } from 'react'
import { RefreshCw } from 'lucide-react'

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'danger' | 'ghost'
export type ButtonSize = 'sm' | 'md' | 'lg' | 'icon'

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: ButtonSize
  loading?: boolean
  loadingText?: string
  icon?: ReactNode
  rightIcon?: ReactNode
  fullWidth?: boolean
  children?: ReactNode
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    variant = 'primary',
    size = 'md',
    loading = false,
    loadingText,
    icon,
    rightIcon,
    fullWidth = false,
    disabled = false,
    className = '',
    type = 'button',
    children,
    ...rest
  },
  ref
) {
  const isActionDisabled = disabled || loading

  const baseClasses = [
    'app-btn',
    `app-btn--${variant}`,
    `app-btn--${size}`,
    loading ? 'app-btn--loading' : '',
    fullWidth ? 'app-btn--full-width' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ')

  const spinnerSize = size === 'sm' ? 14 : size === 'lg' ? 18 : 16

  return (
    <button
      ref={ref}
      type={type}
      disabled={isActionDisabled}
      className={baseClasses}
      {...rest}
    >
      {loading ? (
        <>
          <RefreshCw size={spinnerSize} className="app-btn-spinner" />
          {loadingText ? (
            <span className="app-btn-label">{loadingText}</span>
          ) : children ? (
            <span className="app-btn-label">{children}</span>
          ) : null}
        </>
      ) : (
        <>
          {icon && <span className="app-btn-icon app-btn-icon--left">{icon}</span>}
          {children && <span className="app-btn-label">{children}</span>}
          {rightIcon && <span className="app-btn-icon app-btn-icon--right">{rightIcon}</span>}
        </>
      )}
    </button>
  )
})

export default Button
