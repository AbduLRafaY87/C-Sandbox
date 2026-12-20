import type { ComponentProps } from 'react'

const VARIANTS = {
  primary: 'bg-brand text-white shadow-card hover:bg-brand-deep hover:shadow-lift',
  quiet: 'border border-line-strong bg-surface text-ink hover:border-brand hover:text-brand',
  light: 'bg-white text-brand-deep hover:bg-brand-tint focus-visible:outline-white',
  ghost: 'text-ink hover:bg-sunken',
}
export type ButtonVariant = keyof typeof VARIANTS

/** Shared by buttons and by links that look like buttons. */
export const buttonClass = (variant: ButtonVariant = 'primary', className = '') =>
  `inline-flex min-h-11 items-center justify-center gap-2 rounded-control px-5 font-semibold whitespace-nowrap transition duration-200 ease-out-soft active:scale-[0.97] disabled:pointer-events-none disabled:opacity-60 ${VARIANTS[variant]} ${className}`

export function Button({
  variant,
  className,
  type = 'button',
  ...props
}: ComponentProps<'button'> & { variant?: ButtonVariant }) {
  return <button type={type} className={buttonClass(variant, className)} {...props} />
}
