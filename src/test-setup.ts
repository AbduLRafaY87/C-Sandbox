import '@testing-library/jest-dom/vitest'
import { cleanup, configure } from '@testing-library/react'
import { afterEach } from 'vitest'

// jsdom has no layout, so it does not implement scrolling.
if (typeof Element !== 'undefined') Element.prototype.scrollIntoView = () => {}

// Pages load on demand, and the first import can take a while on a busy computer.
configure({ asyncUtilTimeout: 8000 })

afterEach(cleanup)
