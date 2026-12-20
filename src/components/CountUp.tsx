import { useEffect, useState } from 'react'

/** Counts from an earlier value to the current one. Screen readers get only the final number. */
export function CountUp({ from = 0, to }: { from?: number; to: number }) {
  const [shown, setShown] = useState(from)
  useEffect(() => {
    const still = typeof matchMedia !== 'function' || matchMedia('(prefers-reduced-motion: reduce)').matches
    const start = performance.now()
    let frame = requestAnimationFrame(function step(now) {
      const t = still ? 1 : Math.min(1, (now - start) / 900)
      setShown(Math.round(from + (to - from) * (1 - (1 - t) ** 3)))
      if (t < 1) frame = requestAnimationFrame(step)
    })
    return () => cancelAnimationFrame(frame)
  }, [from, to])
  return (
    <>
      <span aria-hidden="true">{shown}</span>
      <span className="sr-only">{to}</span>
    </>
  )
}
