import { render, screen } from '@testing-library/react'
import { beforeEach, expect, it, vi } from 'vitest'
import { ErrorBoundary } from './ErrorBoundary'

beforeEach(() => vi.spyOn(console, 'error').mockImplementation(() => {}))

const Broken = (): never => {
  throw new Error('Failed to fetch dynamically imported module')
}

it('replaces a crashed page with an explanation, and recovers on the next page', () => {
  const { rerender } = render(
    <ErrorBoundary resetKey="/a">
      <Broken />
    </ErrorBoundary>,
  )
  expect(screen.getByRole('heading', { name: "This page didn't load properly" })).toBeVisible()
  expect(screen.getByRole('button', { name: 'Reload the page' })).toBeVisible()
  rerender(
    <ErrorBoundary resetKey="/b">
      <p>Fine</p>
    </ErrorBoundary>,
  )
  expect(screen.getByText('Fine')).toBeVisible()
})
