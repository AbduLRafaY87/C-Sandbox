/** Turns "L03:5-8" into "Lab 3, pages 5–8". */
export function describeSource(ref: string): string {
  const match = /^L(\d+):(\d+)(?:-(\d+))?$/.exec(ref)
  if (!match) return ref
  const [, lab, from, to] = match
  return `Lab ${Number(lab)}, ${to ? `pages ${from}–${to}` : `page ${from}`}`
}

export const labNumber = (ref: string | undefined): number => Number(/^L(\d+)/.exec(ref ?? '')?.[1] ?? 0)
