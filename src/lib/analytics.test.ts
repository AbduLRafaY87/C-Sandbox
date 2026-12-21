import { expect, it } from 'vitest'
import { withoutDetails } from './analytics'

it('counts the page, but never what a student searched for', () => {
  expect(withoutDetails({ type: 'pageview', url: 'https://site.test/playground?q=my+name#x' })).toEqual({
    type: 'pageview',
    url: 'https://site.test/playground',
  })
})
