/** Unsent code, kept in this browser only and separated by student and problem. */
const keyFor = (student: string, task: string) => `csandbox:draft:${student}:${task}`

export function readDraft(student: string, task: string): string | null {
  try {
    return localStorage.getItem(keyFor(student, task))
  } catch {
    return null
  }
}

/** Saves a draft, or removes it when it matches the starting code. Returns false if the browser refused. */
export function writeDraft(student: string, task: string, code: string, starter: string): boolean {
  try {
    if (code === starter) localStorage.removeItem(keyFor(student, task))
    else localStorage.setItem(keyFor(student, task), code)
    return true
  } catch {
    return false
  }
}
