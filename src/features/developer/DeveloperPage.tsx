import { ArrowUpRight, MapPin } from 'lucide-react'
import type { ReactNode } from 'react'
import { buttonClass } from '@/components/Button'
import { PageTitle } from '@/components/PageTitle'
import { AWARDS, CERTIFICATES, EVENTS, INSTAGRAM, JOURNEY, LINKS, SKILLS } from './developer'
import { ProjectShowcase } from './ProjectShowcase'

/** About the person who built C-Sandbox. The student's own profile is a different page. */
export function DeveloperPage() {
  return (
    <>
      <PageTitle>Developer Info</PageTitle>
      <DeveloperHero />
      <About />
      <Section id="journey" title="The journey so far">
        <DeveloperTimeline />
      </Section>
      <Section id="projects" title="Things I've built">
        <ProjectShowcase />
      </Section>
      <Recognition />
      <Section id="tools" title="What I work with">
        <dl className="grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
          {SKILLS.map(({ group, items }) => (
            <div key={group}>
              <dt className="border-b-2 border-brand pb-2 font-display font-bold">{group}</dt>
              <dd className="mt-3">
                <ul className="space-y-1.5">
                  {items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </dd>
            </div>
          ))}
        </dl>
      </Section>
      <Teaching />
      <Connect />
    </>
  )
}

function DeveloperHero() {
  return (
    <section className="grid items-center gap-x-12 gap-y-10 lg:grid-cols-[minmax(0,1fr)_26rem] lg:pt-4">
      <div className="stagger">
        <p className="flex items-center gap-1.5 text-muted">
          <MapPin aria-hidden="true" className="size-4.5 text-brand" /> Karachi, Pakistan
        </p>
        <h1 className="mt-4 text-[clamp(2.6rem,7vw,5rem)] leading-[1.02]! font-extrabold tracking-[-0.04em]!">
          Hey, I'm <span className="text-brand">Abdul Rafay.</span>
        </h1>
        <p className="mt-6 max-w-xl text-xl leading-relaxed">
          I build digital products, explore technology, and turn ideas into things people can actually use.
        </p>
        <p className="mt-5 text-muted">Full-Stack Developer, Founder, Builder, Educator</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <a href="#projects" className={buttonClass('primary')}>
            See the projects
          </a>
          <a href="#connect" className={buttonClass('quiet')}>
            Get in touch
          </a>
        </div>
      </div>
      <Portrait />
    </section>
  )
}

/** The braces from the C-Sandbox mark open around the portrait. */
function Portrait() {
  const brace = 'absolute top-1/2 h-[72%] w-auto -translate-y-1/2 fill-none stroke-rose'
  return (
    <div className="relative mx-auto w-full max-w-[26rem] px-13">
      <svg aria-hidden="true" viewBox="0 0 40 200" className={`brace-left left-0 ${brace}`}>
        <path d="M34 6C16 6 16 18 16 34v36c0 18-4 28-12 30 8 2 12 12 12 30v36c0 16 0 28 18 28" strokeWidth="7" strokeLinecap="round" />
      </svg>
      <div className="overflow-hidden rounded-panel bg-sunken shadow-float">
        <img
          src="/brand/abdul-rafay-480.webp"
          srcSet="/brand/abdul-rafay-480.webp 480w, /brand/abdul-rafay-900.webp 900w"
          sizes="(min-width: 480px) 20rem, 70vw"
          width={480}
          height={587}
          alt="Abdul Rafay speaking into a microphone at an event"
          fetchPriority="high"
          className="aspect-4/5 w-full object-cover object-top"
        />
      </div>
      <svg aria-hidden="true" viewBox="0 0 40 200" className={`brace-right right-0 ${brace}`}>
        <path d="M6 6c18 0 18 12 18 28v36c0 18 4 28 12 30-8 2-12 12-12 30v36c0 16 0 28-18 28" strokeWidth="7" strokeLinecap="round" />
      </svg>
    </div>
  )
}

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="reveal mt-24 sm:mt-28">
      <h2 id={`${id}-title`} className="mb-9 text-3xl font-extrabold sm:text-4xl">
        {title}
      </h2>
      {children}
    </section>
  )
}

function About() {
  return (
    <section
      aria-labelledby="about-title"
      className="reveal mt-24 grid gap-x-16 gap-y-6 border-t border-line pt-12 sm:mt-28 lg:grid-cols-[18rem_minmax(0,1fr)]"
    >
      <h2 id="about-title" className="text-3xl font-extrabold sm:text-4xl">
        About me
      </h2>
      <div className="max-w-2xl space-y-5 text-lg leading-relaxed">
        <p className="font-display text-2xl leading-snug font-bold">
          I learn best by building something, breaking it, and figuring out why it broke.
        </p>
        <p>
          My full name is Abdul Rafay Chatriwala. I'm a full-stack developer, and the part I enjoy most is the one you can
          see: interfaces where every pixel has a reason to be there. I like practical problems with real people at the
          other end, and I'd rather ship something small that helps than plan something big that doesn't exist.
        </p>
        <p>
          I'm curious about new technology, and lately a lot of that curiosity goes into AI: what it's good at, where it
          fails, and how it can help people learn instead of thinking for them.
        </p>
        <p>
          And I love to teach. Explaining an idea until it clicks for someone else is the best way I know to understand it
          myself. That's where C-Sandbox comes from. I hope it makes your first programming course a little less scary.
        </p>
      </div>
    </section>
  )
}

function DeveloperTimeline() {
  return (
    <ol className="relative border-l-2 border-line pl-7 sm:ml-44 sm:pl-10">
      {JOURNEY.map(({ when, title, place, text }, i) => {
        const now = i === JOURNEY.length - 1
        return (
          <li key={place} className="reveal relative pb-11 last:pb-0">
            <span
              aria-hidden="true"
              className={`absolute top-1.5 -left-[2.28rem] size-4 rounded-full border-3 border-paper sm:-left-[3.03rem] ${
                now ? 'bg-gold ring-4 ring-gold/30' : 'bg-brand'
              }`}
            />
            <p className="text-sm font-medium text-muted sm:absolute sm:top-1 sm:-left-54 sm:w-40 sm:text-right">{when}</p>
            <h3 className="mt-0.5 text-xl font-bold">
              {title} <span className="font-semibold text-brand">at {place}</span>
            </h3>
            <p className="mt-1.5 max-w-prose text-muted">{text}</p>
          </li>
        )
      })}
    </ol>
  )
}

function Recognition() {
  return (
    <Section id="recognition" title="Recognition">
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <div className="rounded-panel bg-night p-6 text-white sm:p-9">
          <h3 className="text-lg font-bold text-gold">Awards</h3>
          <ul className="mt-5 space-y-7">
            {AWARDS.map(({ year, title, text }) => (
              <li key={title}>
                <p className="font-mono text-sm text-night-muted">{year}</p>
                <p className="mt-1 font-display text-xl leading-snug font-bold sm:text-2xl">{title}</p>
                <p className="mt-1 text-night-muted">{text}</p>
              </li>
            ))}
          </ul>
        </div>
        <div className="grid gap-5">
          <SmallList title="Certificates" items={CERTIFICATES} />
          <SmallList title="Events and programmes" items={EVENTS} />
        </div>
      </div>
    </Section>
  )
}

function SmallList({ title, items }: { title: string; items: typeof CERTIFICATES }) {
  return (
    <div className="card rounded-panel! p-6 sm:p-7">
      <h3 className="text-lg font-bold">{title}</h3>
      <ul className="mt-4 space-y-4">
        {items.map((item) => (
          <li key={item.title} className="grid grid-cols-[3.25rem_1fr]">
            <span className="pt-0.5 font-mono text-sm text-muted">{item.year}</span>
            <span>
              <span className="block font-semibold">{item.title}</span>
              <span className="block text-sm text-muted">{item.text}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

function Teaching() {
  return (
    <section
      aria-labelledby="teaching-title"
      className="reveal mt-24 grid items-center gap-x-14 gap-y-8 rounded-panel bg-brand-tint p-7 sm:mt-28 sm:p-12 lg:grid-cols-[minmax(0,1fr)_auto]"
    >
      <div>
        <h2 id="teaching-title" className="text-3xl font-extrabold sm:text-4xl">
          Rafay Guides
        </h2>
        <p className="mt-4 max-w-2xl text-lg">
          On Instagram, I share what I learn while building products: development, interface design, design systems and
          productivity. There are also practical computer science reels for students who are preparing for their board
          exams.
        </p>
      </div>
      <a href={INSTAGRAM} target="_blank" rel="noreferrer" className={buttonClass('primary', 'justify-self-start')}>
        Follow @rafay.guides <ArrowUpRight aria-hidden="true" className="size-4.5" />
      </a>
    </section>
  )
}

function Connect() {
  return (
    <section
      id="connect"
      aria-labelledby="connect-title"
      className="reveal mt-5 rounded-panel bg-linear-to-br from-brand to-brand-deep p-7 text-white sm:p-12"
    >
      <h2 id="connect-title" className="max-w-2xl text-3xl font-extrabold sm:text-5xl">
        Have an interesting idea? Let's build something meaningful.
      </h2>
      <ul className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {LINKS.map(({ label, detail, href }) => (
          <li key={label}>
            <a
              href={href}
              target="_blank"
              rel="noreferrer"
              className="group flex min-h-20 items-center justify-between gap-3 rounded-card bg-white p-4 text-ink transition-transform duration-300 ease-out-soft hover:-translate-y-1 focus-visible:outline-white"
            >
              <span className="min-w-0">
                <span className="block font-display font-bold group-hover:text-brand">{label}</span>
                <span className="block truncate text-sm text-muted">{detail}</span>
              </span>
              <ArrowUpRight
                aria-hidden="true"
                className="size-5 shrink-0 text-brand transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              />
            </a>
          </li>
        ))}
      </ul>
    </section>
  )
}
