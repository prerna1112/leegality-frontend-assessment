// Route-level render-error safety net (plan §8, §9b.10).
//
// Fetch errors are handled inline by `useProducts`; this catches the OTHER
// crash mode — render-time exceptions from malformed data, missing fields,
// or downstream bugs. Without this, those bugs white-screen the whole app.
//
// Telemetry seam (plan §9c.4): `componentDidCatch` is the wire-up point
// for Sentry / equivalent. Out of scope here; we just log to the console.

import { Component } from 'react';

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
    this.handleReload = this.handleReload.bind(this);
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, info) {
    // Telemetry seam — would call Sentry.captureException(error, { extra: info })
    // in production. Keep the console log so dev sees the stack.
    console.error('[ErrorBoundary] caught render error:', error, info);
  }

  handleReload() {
    // Full reload over an in-app retry — the component tree is in a bad
    // state and the simplest correct recovery is a clean mount.
    if (typeof window !== 'undefined') {
      window.location.reload();
    }
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    if (this.props.fallback) {
      return typeof this.props.fallback === 'function'
        ? this.props.fallback(this.state.error, this.handleReload)
        : this.props.fallback;
    }

    return (
      <div
        role="alert"
        className="mx-auto max-w-md p-8 text-center"
      >
        <h1 className="mb-2 text-xl font-semibold text-slate-900">
          Something went wrong.
        </h1>
        <p className="mb-4 text-sm text-slate-600">
          We hit an unexpected error while rendering this page. Reloading
          usually fixes it.
        </p>
        <button
          type="button"
          onClick={this.handleReload}
          className="min-h-11 min-w-11 rounded bg-blue-600 px-4 py-2 text-sm font-medium text-white focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
        >
          Reload page
        </button>
      </div>
    );
  }
}

export default ErrorBoundary;
