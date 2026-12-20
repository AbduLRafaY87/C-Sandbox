import type { ComponentProps } from 'react'

const variants = {
  primary: 'bg-brand text-white hover:bg-brand-deep',
  quiet: 'border border-line-strong bg-surface text-ink hover:border-brand hover:text-brand',
}

export function Button({
  variant = 'primary',
  className = '',
  type = 'button',
  ...props
}: ComponentProps<'button'> & { variant?: keyof typeof variants }) {
  return (
    <button
      type={type}
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-5 font-semibold transition-colors active:translate-y-px disabled:opacity-60 ${variants[variant]} ${className}`}
      {...props}
    />
  )
}
