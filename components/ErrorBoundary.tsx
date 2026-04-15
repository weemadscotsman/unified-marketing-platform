'use client';

import { Component, ReactNode } from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

function tw(...classes: (string | boolean | undefined)[]) {
  return twMerge(clsx(...classes));
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('ErrorBoundary caught an error:', error, errorInfo);
  }

  handleRetry = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <div className="flex flex-col items-center justify-center min-h-[400px] p-8 rounded-2xl border border-red-500/20 bg-red-500/5">
          <div className="flex items-center justify-center w-16 h-16 mb-6 rounded-full bg-gradient-to-br from-red-500/20 to-red-600/20">
            <AlertCircle className="w-8 h-8 text-red-400" />
          </div>
          <h2 className="text-xl font-semibold text-white mb-2">Something went wrong</h2>
          <p className="text-slate-400 text-center max-w-md mb-6">
            We encountered an unexpected error. Please try again or contact support if the problem persists.
          </p>
          {this.state.error && (
            <pre className="text-xs text-slate-500 bg-slate-900/50 p-4 rounded-lg overflow-auto max-w-full mb-6 font-mono">
              {this.state.error.message}
            </pre>
          )}
          <button
            onClick={this.handleRetry}
            className={tw(
              'inline-flex items-center gap-2 px-6 py-3 rounded-xl',
              'bg-gradient-to-r from-violet-500 to-purple-600',
              'text-white font-medium text-sm',
              'hover:from-violet-400 hover:to-purple-500',
              'transition-all duration-300',
              'shadow-lg shadow-violet-500/25'
            )}
          >
            <RefreshCw className="w-4 h-4" />
            Try Again
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
