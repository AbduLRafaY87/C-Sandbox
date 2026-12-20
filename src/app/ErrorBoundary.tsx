import { Component, type ReactNode } from 'react'

interface Props {
  /** Changing this, for example to a new path, gives the page another chance. */
  resetKey?: string
  children: ReactNode
}

/** Catches a crash, or a page file that could not be downloaded, so the student never sees a blank screen. */
export class ErrorBoundary extends Component<Props, { failed: boolean }> {
  override state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  override componentDidUpdate(previous: Props) {
    if (this.state.failed && previous.resetKey !== this.props.resetKey) this.setState({ failed: false })
  }

  override render() {
    if (!this.state.failed) return this.props.children
    return (
      <div role="alert" className="mx-auto max-w-xl px-5 py-16">
        <h1 className="text-3xl font-bold">This page didn't load properly</h1>
        <p className="mt-3">
          Your saved progress and code drafts are safe. Reload the page, and check your connection if it happens again.
        </p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="mt-6 inline-flex min-h-11 items-center rounded-control bg-brand px-5 font-semibold text-white hover:bg-brand-deep"
        >
          Reload the page
        </button>
      </div>
    )
  }
}
