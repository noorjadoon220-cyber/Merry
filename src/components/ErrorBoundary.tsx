import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';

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
    let displayMessage = error.message || 'An unexpected application error occurred.';
    try {
      const parsed = JSON.parse(displayMessage) as { error?: string };
      if (parsed.error) {
        displayMessage = parsed.error;
      }
    } catch {
      // Keep original message
    }
    return {
      hasError: true,
      message: displayMessage,
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Uncaught UI error:', error, info);
  }

  handleReload = (): void => {
    this.setState({ hasError: false, message: '' });
  };

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F8F8F6] text-[#141619] flex items-center justify-center px-6 py-16">
          <div className="max-w-md w-full bg-white border border-[#E6E6E2] p-8 text-center">
            <div className="inline-flex items-center justify-center w-10 h-10 bg-[#F3F2EE] text-[#9A3412] mb-4">
              <AlertCircle className="w-5 h-5" aria-hidden="true" />
            </div>
            <h1 className="font-display text-xl font-semibold tracking-tight mb-2">
              Something went wrong
            </h1>
            <p className="text-sm text-[#5A6068] leading-relaxed mb-6">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={this.handleReload}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium bg-[#141619] text-white hover:bg-[#2A2E33] transition-colors cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" aria-hidden="true" />
              <span>Try Again</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
