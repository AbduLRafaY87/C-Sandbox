import '@testing-library/jest-dom/vitest'
import { cleanup, configure } from '@testing-library/react'
import { afterEach } from 'vitest'

// jsdom has no layout, so it does not implement scrolling.
if (typeof Element !== 'undefined') Element.prototype.scrollIntoView = () => {}
// Nor does it implement modal dialogs. This keeps the parts the app relies on: open, close and Escape.
if (typeof HTMLDialogElement !== 'undefined') {
  HTMLDialogElement.prototype.showModal = function () {
    this.setAttribute('open', '')
    this.addEventListener('keydown', (event) => event.key === 'Escape' && this.close())
  }
  HTMLDialogElement.prototype.close = function () {
    if (!this.hasAttribute('open')) return
    this.removeAttribute('open')
    this.dispatchEvent(new Event('close'))
  }
}

// Pages load on demand, and the first import can take a while on a busy computer.
configure({ asyncUtilTimeout: 8000 })

afterEach(cleanup)
