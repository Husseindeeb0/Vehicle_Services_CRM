import { Component, type ReactNode } from 'react'
import Button from './Button'

/**
 * Shows a message instead of a white screen when a page crashes or its file could not be downloaded.
 * A failed request does not come here: each list and form shows its own error.
 * React can only catch a crash with a class, so this is the only class component of the project.
 */
export default class ErrorBoundary extends Component<{ children: ReactNode }, { hasCrashed: boolean }> {
  state = { hasCrashed: false }

  static getDerivedStateFromError() {
    return { hasCrashed: true }
  }

  render() {
    if (!this.state.hasCrashed) {
      return this.props.children
    }

    return (
      <div role="alert" className="flex min-h-[60vh] flex-col items-center justify-center gap-3 p-6 text-center">
        <h1 className="text-lg font-semibold">Something went wrong</h1>
        <p className="text-sm text-muted">This page could not be shown. Reload it and try again.</p>
        <Button onClick={() => window.location.reload()}>Reload the page</Button>
      </div>
    )
  }
}
