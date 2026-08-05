import { Component, type ErrorInfo, type ReactNode } from 'react'

interface Props { children: ReactNode }
interface State { error: Error | null }

/**
 * Catches render-time errors so an unexpected failure shows an actionable
 * message instead of a blank page.
 */
export default class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Unhandled render error', error, info.componentStack)
  }

  handleReset = () => {
    this.setState({ error: null })
  }

  render() {
    const { error } = this.state
    if (!error) return this.props.children

    return (
      <div role="alert" className="min-h-screen flex items-center justify-center bg-slate-950 px-6">
        <div className="glass-card max-w-lg w-full p-6 space-y-4">
          <h1 className="text-lg font-bold text-slate-100">Something went wrong</h1>
          <p className="text-sm text-slate-400">
            The interface hit an unexpected error and stopped rendering. Details are in the
            browser console.
          </p>
          <pre className="text-xs text-rose-300 bg-slate-900/80 border border-slate-800 rounded-lg p-3 overflow-x-auto whitespace-pre-wrap">
            {error.message}
          </pre>
          <button
            type="button"
            onClick={this.handleReset}
            className="px-3 py-1.5 rounded-lg bg-brand-500/20 hover:bg-brand-500/30 text-brand-300 text-xs font-semibold border border-brand-500/30 transition-colors"
          >
            Try again
          </button>
        </div>
      </div>
    )
  }
}
