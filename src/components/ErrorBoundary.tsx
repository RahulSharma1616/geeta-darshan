import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<
  {children: React.ReactNode},
  ErrorBoundaryState
> {
  constructor(props: {children: React.ReactNode}) {
    super(props);
    this.state = {hasError: false};
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return {hasError: true};
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('Geeta Darshan runtime error:', error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-dvh flex items-center justify-center bg-[var(--bg-canvas)] text-[var(--text-primary)] p-6">
          <div className="max-w-md w-full rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-7 text-center space-y-4">
            <h1 className="font-display text-2xl font-semibold text-[var(--text-primary)]">
              Something paused unexpectedly
            </h1>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              Your reading progress and saved notes remain safe. Please refresh the page to continue
              your study.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="min-h-[44px] px-5 py-2 rounded-lg bg-[var(--accent-primary)] text-sm font-medium text-[var(--accent-on-primary)] hover:bg-[var(--accent-primary-hover)] transition-colors cursor-pointer"
            >
              Refresh App
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
