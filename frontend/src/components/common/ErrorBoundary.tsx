import React, { Component, ErrorInfo, ReactNode } from 'react';
import { ErrorState } from './ErrorState';

export interface ErrorBoundaryProps {
  children: ReactNode;
  fallbackTitle?: string;
  fallbackMessage?: string;
  onReset?: () => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

/**
 * Global or modular Error Boundary to catch render errors and present a graceful ErrorState screen.
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public state: ErrorBoundaryState = {
    hasError: false,
    error: null,
  };

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    console.error('[ErrorBoundary caught error]:', error, errorInfo);
    const msg = error?.message || '';
    if (
      msg.includes('Failed to fetch dynamically imported module') ||
      msg.includes('Importing a module script failed') ||
      error?.name === 'ChunkLoadError'
    ) {
      try {
        const key = 'arsp_chunk_reload';
        if (!sessionStorage.getItem(key)) {
          sessionStorage.setItem(key, '1');
          window.location.reload();
        }
      } catch {}
    }
  }

  public handleReset = (): void => {
    this.setState({ hasError: false, error: null });
    if (this.props.onReset) {
      this.props.onReset();
    }
  };

  public render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="p-6 max-w-4xl mx-auto my-8">
          <ErrorState
            title={this.props.fallbackTitle || 'Component Rendering Error'}
            message={
              this.props.fallbackMessage ||
              'A runtime error occurred while rendering this interface. Please retry or refresh the page.'
            }
            errorDetails={this.state.error}
            onRetry={this.handleReset}
            retryLabel="Reload Component"
            secondaryActionLabel="Go to Home"
            onSecondaryAction={() => {
              window.location.href = '/';
            }}
          />
        </div>
      );
    }

    return this.props.children;
  }
}
