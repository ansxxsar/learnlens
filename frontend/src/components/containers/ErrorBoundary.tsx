import { Component } from "react";
import type { ErrorInfo, ReactNode } from "react";

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

// Shows a way out instead of a blank page when a component crashes. Error
// boundaries must be class components in React.
export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    // Only the error and component stack, never page data or student code.
    console.error("LearnLens crashed:", error.message, info.componentStack);
  }

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <main className="auth-page" id="main-content" tabIndex={-1}>
        <section className="auth-panel status-page">
          <span className="status-page__code" aria-hidden="true">
            !
          </span>
          <h1>Something went wrong</h1>
          <p>
            This page stopped working. Your submitted work is saved. Reload to
            try again.
          </p>
          <div className="status-page__actions">
            <button
              type="button"
              className="primary-button"
              onClick={() => window.location.reload()}
            >
              Reload the page
            </button>
            <a className="secondary-button" href="/">
              Go to the home page
            </a>
          </div>
        </section>
      </main>
    );
  }
}
