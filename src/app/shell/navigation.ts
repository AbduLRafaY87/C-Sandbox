import { BookOpen, SquareTerminal, Trophy } from 'lucide-react'

export const DESTINATIONS = [
  { to: '/playground', label: 'Playground', icon: SquareTerminal },
  { to: '/competition', label: 'Competition', icon: Trophy },
  { to: '/learning', label: 'Learning', icon: BookOpen },
] as const

/** The workspace fills the window; every other page has a readable width and a footer. */
export const isWorkspace = (pathname: string) => /^\/playground\/./.test(pathname)
