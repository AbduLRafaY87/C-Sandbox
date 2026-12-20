/** The product mark: a C between braces, like a block of code. */
export function LogoMark({ className = 'size-9' }: { className?: string }) {
  return (
    <svg viewBox="0 0 36 36" aria-hidden="true" className={className}>
      <rect width="36" height="36" rx="10" className="fill-brand" />
      <g fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12.5 9.5c-2.6 0-3 1.2-3 3.2v2.4c0 1.7-.8 2.9-2.2 2.9 1.4 0 2.2 1.2 2.2 2.9v2.4c0 2 .4 3.200 3 3.200" opacity=".55" />
        <path d="M23.500 9.500c2.600 0 3 1.200 3 3.200v2.400c0 1.700.8 2.900 2.200 2.900-1.400 0-2.200 1.200-2.200 2.900v2.400c0 2-.4 3.200-3 3.200" opacity=".55" />
        <path d="M21 15.200a4 4 0 1 0 0 5.600" />
      </g>
    </svg>
  )
}
