import { ArrowUpRight } from 'lucide-react'
import { MORE_PROJECTS, PROJECTS, type Project } from './developer'

export function ProjectShowcase() {
  return (
    <>
      <ul className="grid gap-5 md:grid-cols-2">
        {PROJECTS.map((project) => (
          <ProjectCard key={project.name} project={project} />
        ))}
      </ul>
      <h3 className="mt-12 mb-3 text-xl font-bold">More projects</h3>
      <ul className="border-t border-line">
        {MORE_PROJECTS.map(({ name, text, stack, href }) => (
          <li key={name} className="border-b border-line">
            <a
              href={href}
              target="_blank"
              rel="noreferrer"
              className="group grid gap-x-6 gap-y-0.5 py-4 transition-[padding] duration-300 ease-out-soft hover:pl-3 sm:grid-cols-[13rem_1fr_12rem_1.25rem] sm:items-center"
            >
              <span className="font-display text-lg font-bold group-hover:text-brand">{name}</span>
              <span className="text-muted">{text}</span>
              <span className="font-mono text-sm text-muted">{stack}</span>
              <ArrowUpRight aria-hidden="true" className="hidden size-5 text-brand sm:block" />
            </a>
          </li>
        ))}
      </ul>
    </>
  )
}

function ProjectCard({ project: { name, art, role, text, stack, links } }: { project: Project }) {
  return (
    <li className="group flex flex-col overflow-hidden rounded-panel border border-line bg-surface shadow-card transition-shadow duration-300 hover:shadow-lift">
      <ProjectArt art={art} />
      <div className="flex flex-1 flex-col p-6 sm:p-7">
        <p className="text-sm font-medium text-brand">{role}</p>
        <h3 className="mt-1 text-2xl font-extrabold">{name}</h3>
        <p className="mt-2.5 text-muted">{text}</p>
        <p className="mt-4 mb-5 font-mono text-sm">{stack.join(', ')}</p>
        <div className="mt-auto flex flex-wrap gap-x-6">
          {links.map(({ label, href }) => (
            <a
              key={href}
              href={href}
              target="_blank"
              rel="noreferrer"
              aria-label={`${label}: ${name}`}
              className="inline-flex min-h-11 items-center gap-1 font-semibold text-brand hover:underline"
            >
              {label} <ArrowUpRight aria-hidden="true" className="size-4" />
            </a>
          ))}
        </div>
      </div>
    </li>
  )
}

const FIELD: Record<Project['art'], string> = {
  network: 'bg-night',
  code: 'bg-brand-tint',
  letter: 'bg-brand',
  shapes: 'bg-gold-tint',
}

/** An emblem for each project, drawn here. These are not screenshots and do not pretend to be. */
function ProjectArt({ art }: { art: Project['art'] }) {
  return (
    <div aria-hidden="true" className={`h-48 overflow-hidden sm:h-56 ${FIELD[art]}`}>
      <svg
        viewBox="0 0 400 200"
        preserveAspectRatio="xMidYMid slice"
        className="size-full transition-transform duration-700 ease-out-soft group-hover:scale-105"
      >
        {art === 'network' && <Network />}
        {art === 'code' && <Code />}
        {art === 'letter' && <Letter />}
        {art === 'shapes' && <Shapes />}
      </svg>
    </div>
  )
}

const PEOPLE = [
  [200, 100, 13], [128, 66, 7], [268, 58, 8], [292, 128, 6], [140, 148, 8], [70, 104, 5], [214, 168, 5], [336, 84, 5], [188, 32, 5], [86, 34, 4], [356, 150, 4], [52, 164, 4],
] as const
const TIES = [[0, 1], [0, 2], [0, 3], [0, 4], [1, 5], [4, 6], [2, 7], [2, 8], [1, 9], [3, 10], [4, 11], [1, 4], [2, 3]] as const

function Network() {
  return (
    <>
      {TIES.map(([from, to]) => (
        <line
          key={`${from}-${to}`}
          x1={PEOPLE[from]?.[0]}
          y1={PEOPLE[from]?.[1]}
          x2={PEOPLE[to]?.[0]}
          y2={PEOPLE[to]?.[1]}
          className="stroke-night-line"
          strokeWidth="1.5"
        />
      ))}
      {PEOPLE.map(([x, y, r], i) => (
        <circle key={i} cx={x} cy={y} r={r} className={i === 0 ? 'fill-gold' : i % 3 === 0 ? 'fill-rose' : 'fill-night-muted'} />
      ))}
    </>
  )
}

function Code() {
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round" className="stroke-brand">
      <path d="M140 42c-20 0-24 10-24 26v14c0 11-6 18-16 18 10 0 16 7 16 18v14c0 16 4 26 24 26" strokeWidth="9" opacity=".35" />
      <path d="M260 42c20 0 24 10 24 26v14c0 11 6 18 16 18-10 0-16 7-16 18v14c0 16-4 26-24 26" strokeWidth="9" opacity=".35" />
      <path d="M222 78a31 31 0 1 0 0 44" strokeWidth="11" />
    </g>
  )
}

function Letter() {
  return (
    <>
      <circle cx="200" cy="100" r="150" fill="none" strokeWidth="1" className="stroke-rose" opacity=".3" />
      <circle cx="200" cy="100" r="190" fill="none" strokeWidth="1" className="stroke-rose" opacity=".2" />
      <path d="M262 46a82 82 0 1 0 0 108" fill="none" strokeWidth="30" className="stroke-white" />
      <circle cx="286" cy="158" r="13" className="fill-gold" />
    </>
  )
}

function Shapes() {
  return (
    <>
      <rect x="92" y="52" width="96" height="96" className="fill-brand" />
      <circle cx="212" cy="100" r="48" className="fill-gold" />
      <path d="M308 148H224l42-96z" className="fill-ink" />
    </>
  )
}
