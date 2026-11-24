import React from 'react';

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
  detail: string | null;
}

export class ErrorBoundary extends React.Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, message: '', detail: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let message = error.message || 'An unexpected error occurred.';
    let detail: string | null = null;

    try {
      const parsed = JSON.parse(error.message) as {
        error?: string;
        operationType?: string;
        path?: string;
      };
      if (parsed && parsed.error) {
        message = parsed.error;
        detail = `Operation: ${parsed.operationType ?? 'unknown'} · Path: ${parsed.path ?? 'n/a'}`;
      }
    } catch {
      // Plain non-JSON error message
    }

    return {
      hasError: true,
      message,
      detail,
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#111018] text-white flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-[28px] bg-[#191724] border border-white/[0.1] p-6 space-y-4">
            <p className="text-xs font-mono uppercase tracking-wider text-[#EE8408]">
              Stayhard Recovery
            </p>
            <h1 className="font-display text-xl font-bold text-white">
              Something interrupted your session
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed">
              {this.state.message}
            </p>
            {this.state.detail && (
              <p className="text-xs font-mono text-slate-400 break-all bg-black/40 rounded-xl p-3">
                {this.state.detail}
              </p>
            )}
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full min-h-[44px] rounded-full bg-[#776BBC] hover:bg-[#867ad0] text-white text-sm font-semibold transition-colors"
            >
              Reload App
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
