import React, { Component, ErrorInfo, ReactNode } from 'react';
import { isStaleChunkError, reloadForStaleChunk } from '@/lib/staleChunkReload';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
  reloading: boolean;
}

class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
    reloading: false,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error, reloading: isStaleChunkError(error) };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error:', error, errorInfo);
    if (isStaleChunkError(error) && reloadForStaleChunk()) {
      this.setState({ reloading: true });
    } else if (isStaleChunkError(error)) {
      this.setState({ reloading: false });
    }
  }

  public render() {
    if (this.state.hasError) {
      if (this.state.reloading) {
        return <div className="min-h-screen bg-[#0c1322]" aria-busy="true" />;
      }

      return (
        <div style={{ 
          padding: '20px', 
          textAlign: 'center',
          color: 'red',
          fontFamily: 'monospace'
        }}>
          <h1>Something went wrong</h1>
          <pre>{this.state.error?.toString()}</pre>
          <pre>{this.state.error?.stack}</pre>
          <button onClick={() => window.location.reload()}>
            Reload Page
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
