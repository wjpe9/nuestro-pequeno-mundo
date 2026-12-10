import { Component } from 'react';
import type { ErrorInfo, ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'Ocurrió un error inesperado.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('ErrorBoundary capturó un error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen winter-atmosphere text-[var(--theme-on-bg)] flex items-center justify-center p-6">
          <div className="max-w-md w-full keepsake-card rounded-2xl p-6 text-center text-[var(--theme-text)] space-y-4">
            <h1 className="font-display text-xl font-semibold">
              Algo necesitaba un pequeño respiro
            </h1>
            <p className="text-sm text-[var(--theme-text-muted)]">
              No te preocupes, tus recuerdos están a salvo. Puedes recargar la página para volver a entrar.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 rounded-xl bg-[var(--theme-primary)] text-[var(--theme-primary-contrast)] text-sm font-medium hover:bg-[var(--theme-primary-hover)] transition cursor-pointer"
            >
              Recargar página
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
