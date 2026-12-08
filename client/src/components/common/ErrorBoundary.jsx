import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      message: error?.message || 'An unexpected rendering error occurred.',
    };
  }

  handleReset = () => {
    this.setState({ hasError: false, message: '' });
    this.props.onReset?.();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          className="flex min-h-[260px] flex-col items-center justify-center gap-3 rounded border border-[#FF4D4D]/40 bg-[#101010] p-6 text-center"
        >
          <AlertTriangle className="h-6 w-6 text-[#FF4D4D]" />
          <div className="font-display text-sm font-semibold text-[#F5F5F5]">
            {this.props.fallbackTitle || 'Module Failed to Render'}
          </div>
          <p className="max-w-md text-xs text-[#929292]">{this.state.message}</p>
          <button
            type="button"
            onClick={this.handleReset}
            className="inline-flex items-center gap-1.5 rounded border border-[#00D9FF]/50 bg-[#00D9FF]/10 px-3 py-1.5 text-xs font-medium text-[#00D9FF] hover:bg-[#00D9FF]/20"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Retry Module
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
