import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { DeveloperPage } from './DeveloperPage'

describe('developer page', () => {
  it('introduces the developer and links only to secure addresses that open safely', () => {
    const { container } = render(<DeveloperPage />)
    expect(screen.getByRole('heading', { level: 1, name: "Hey, I'm Abdul Rafay." })).toBeVisible()
    const outside = [...container.querySelectorAll<HTMLAnchorElement>('a[target=_blank]')]
    expect(outside.length).toBeGreaterThan(10)
    for (const link of outside) {
      expect(link.href).toMatch(/^https:/)
      expect(link.rel).toBe('noreferrer')
    }
    // No address was supplied for publication, so none may appear.
    expect(container.innerHTML).not.toMatch(/mailto:|tel:|@gmail/)
  })

  it('points every jump link at a section that exists', () => {
    const { container } = render(<DeveloperPage />)
    for (const link of container.querySelectorAll('a[href^="#"]'))
      expect(container.querySelector(link.getAttribute('href') ?? '')).not.toBeNull()
  })
})
