import type { BeforeSend } from '@vercel/analytics/react'

/** Only the page is counted. What a student typed into search or a filter is part of the address, so it is cut off. */
export const withoutDetails: BeforeSend = (event) => {
  const { origin, pathname } = new URL(event.url)
  return { ...event, url: origin + pathname }
}
