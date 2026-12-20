/**
 * Everything the Developer Info page says. Each fact comes from Abdul Rafay's own website, GitHub account, Instagram
 * profile, the Beyond YLC site, or from Abdul Rafay directly; docs/developer-page.md lists which.
 */

export const LINKS = [
  { label: 'Website', detail: 'archatriwala.com', href: 'https://www.archatriwala.com/' },
  { label: 'LinkedIn', detail: 'abdul-rafay-chatriwala', href: 'https://www.linkedin.com/in/abdul-rafay-chatriwala/' },
  { label: 'GitHub', detail: 'AbduLRafaY87', href: 'https://github.com/AbduLRafaY87' },
  { label: 'Instagram', detail: '@rafay.guides', href: 'https://www.instagram.com/rafay.guides/' },
]
export const INSTAGRAM = 'https://www.instagram.com/rafay.guides/'

export const JOURNEY = [
  {
    when: '2022 to 2023',
    title: 'Web Developer Intern',
    place: 'TechTics Club',
    text: 'Rebuilt the club website so that it works on every screen size.',
  },
  {
    when: '2023 to 2024',
    title: 'Course Instructor',
    place: 'Mughal Collegiate',
    text: 'Taught web development and design, and mentored more than 100 students.',
  },
  {
    when: 'Since 2024',
    title: 'Co-Founder',
    place: 'Prime Creators',
    text: 'Started a creative agency for branding and web work.',
  },
  {
    when: 'June to July 2025',
    title: 'Full-Stack Developer Intern',
    place: 'ConnectHear',
    text: 'Worked on a React and Node.js app for people with hearing loss, with real-time transcription and an interface designed around accessibility.',
  },
  {
    when: 'January to May 2026',
    title: 'Lead Developer',
    place: 'School Of Leadership',
    text: 'Led development, and replaced scattered email threads with a proper development process.',
  },
  {
    when: 'Now',
    title: 'Founder and Lead Developer',
    place: 'Chatriwala',
    text: 'My own studio. It started as a refusal to ship anything that feels like a template.',
  },
]

export const AWARDS = [
  {
    year: '2026',
    title: "1st place, Web Development, IBA ProBattle '26",
    text: 'IBA Computer Science Society. 47 teams and more than 120 participants.',
  },
  {
    year: '2025',
    title: '1st place, Web Development using AI, Robofest 2025',
    text: 'TechTics Club, Beaconhouse PECHS Campus.',
  },
  {
    year: '2023',
    title: '3rd place, Web Development, Robofest 2023',
    text: "TechTics Club, Generation's School South Campus.",
  },
]
export const CERTIFICATES = [
  { year: '2025', title: 'Microsoft Office Specialist', text: 'Certified by Microsoft.' },
  {
    year: '2024',
    title: 'Certificate of Appreciation, Problem Solving',
    text: 'Sitarey National Digital Learning Competition.',
  },
]
export const EVENTS = [
  { year: '2025', title: 'Google I/O Extended', text: 'Attended as a participant.' },
  { year: '2025', title: 'Young Leaders Conference', text: 'Alumnus. Beyond YLC grew out of it.' },
]

export interface Project {
  name: string
  art: 'network' | 'letter' | 'shapes' | 'code'
  role: string
  text: string
  stack: string[]
  links: { label: string; href: string }[]
}
export const PROJECTS: Project[] = [
  {
    name: 'Beyond YLC',
    art: 'network',
    role: 'Initiator and platform architect',
    text: 'A conference ends, and the ideas usually end with it. Beyond YLC began as a social action project and became the place where alumni of the Young Leaders Conference carry on.',
    stack: ['Next.js', 'React', 'Tailwind CSS'],
    links: [{ label: 'Visit the site', href: 'https://beyondylc.sol.edu.pk/' }],
  },
  {
    name: 'C-Sandbox',
    art: 'code',
    role: 'Creator',
    text: "The platform you're using. It takes first-year students from their first printf to dynamic memory, with problems that follow the lab manuals and real feedback on every submission.",
    stack: ['React', 'TypeScript', 'Tailwind CSS', 'Supabase'],
    links: [{ label: 'View the code', href: 'https://github.com/AbduLRafaY87/C-Sandbox' }],
  },
  {
    name: 'Chatriwala',
    art: 'letter',
    role: 'Founder and lead developer',
    text: 'My own studio for websites and digital products that look like they belong to the people who ordered them.',
    stack: ['Web development', 'UI/UX design'],
    links: [{ label: 'Visit the studio', href: 'https://www.archatriwala.com/' }],
  },
  {
    name: 'Prime Creators',
    art: 'shapes',
    role: 'Co-founder',
    text: 'A creative agency that helps businesses with branding and the web.',
    stack: ['React', 'JavaScript', 'CSS'],
    links: [{ label: 'Visit the site', href: 'https://primecreators.co/' }],
  },
]
export const MORE_PROJECTS = [
  { name: 'CodeShell', text: 'A code editor that runs in the browser', stack: 'React, Monaco', href: 'https://code-shell.vercel.app' },
  {
    name: 'ClickWise',
    text: 'Helps older adults practise everyday digital skills. Made for the Build4Better Hackathon 2026',
    stack: 'React Native, Expo',
    href: 'https://github.com/AbduLRafaY87/clickwise',
  },
  { name: 'FocusFriction', text: 'A calm study app that protects focus, for web and mobile', stack: 'Next.js, React Native', href: 'https://focusfriction.vercel.app' },
  {
    name: 'Nodetrace',
    text: 'An editor extension that maps a codebase and finds dead code',
    stack: 'TypeScript',
    href: 'https://github.com/AbduLRafaY87/Nodetrace',
  },
  {
    name: 'Global Student Cube',
    text: 'A web app for students, with roles for parents and counsellors',
    stack: 'Next.js, Supabase',
    href: 'https://github.com/AbduLRafaY87/Global-Student-Cube',
  },
  {
    name: 'TechTics Club',
    text: 'The website of a student technology club',
    stack: 'React',
    href: 'https://tech-tics-club-website.vercel.app',
  },
]

export const SKILLS = [
  { group: 'Interfaces', items: ['React', 'Next.js', 'JavaScript', 'TypeScript', 'Tailwind CSS', 'HTML and CSS', 'Framer Motion'] },
  { group: 'Servers and data', items: ['Node.js', 'Express.js', 'MongoDB', 'Supabase', 'PostgreSQL'] },
  { group: 'Mobile', items: ['React Native', 'Expo'] },
  { group: 'Design', items: ['UI/UX design', 'Figma', 'Design systems'] },
]
