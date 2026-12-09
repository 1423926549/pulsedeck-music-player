import React from 'react';

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

/** Catches unexpected renderer errors so the window never falls back to a blank screen. */
export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || '界面渲染发生异常',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('PulseDeck renderer ErrorBoundary caught:', error, info);
  }

  render(): React.ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="app-shell theme-aurora w-full h-full flex items-center justify-center p-6 border p-border">
        <div className="liquid-surface max-w-md w-full rounded-2xl border p-border p-surface p-5 space-y-3 text-center">
          <div className="text-sm font-semibold">界面遇到异常</div>
          <div className="text-xs p-muted break-words">{this.state.message}</div>
          <div className="pt-1 flex justify-center">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="jelly-btn px-4 py-1.5 rounded-xl p-accent-bg text-xs font-medium cursor-pointer"
            >
              重新加载界面
            </button>
          </div>
        </div>
      </div>
    );
  }
}
