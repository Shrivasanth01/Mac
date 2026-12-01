'use client';

import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RotateCcw, Home } from 'lucide-react';
import { Button } from './Button';

interface Props {
  children: ReactNode;
  fallbackTitle?: string;
}

interface State {
  hasError: boolean;
  error?: Error;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('[MMES ErrorBoundary caught]:', error, errorInfo);
  }

  private handleReset = () => {
    this.setState({ hasError: false, error: undefined });
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="p-8 max-w-lg mx-auto my-12 text-center bg-white/95 backdrop-blur-xl rounded-3xl border border-slate-200/90 shadow-xl ring-1 ring-slate-900/5">
          <div className="w-14 h-14 mx-auto mb-4 rounded-2xl bg-rose-50 border border-rose-200/80 flex items-center justify-center text-rose-600 shadow-xs">
            <AlertTriangle className="w-7 h-7" />
          </div>
          <h3 className="text-base font-bold text-slate-900 mb-1.5 tracking-tight">
            {this.props.fallbackTitle || 'A rendering error occurred'}
          </h3>
          <p className="text-xs text-slate-500 leading-relaxed mb-6 font-mono bg-slate-50 p-3 rounded-xl border border-slate-200/80 max-w-md mx-auto break-words">
            {this.state.error?.message || 'An unexpected client error occurred while rendering this view.'}
          </p>
          <div className="flex items-center justify-center gap-3">
            <Button
              size="sm"
              variant="secondary"
              leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
              onClick={this.handleReset}
            >
              Try Again
            </Button>
            <Button
              size="sm"
              variant="primary"
              leftIcon={<Home className="w-3.5 h-3.5 text-[#C5A059]" />}
              onClick={() => {
                if (typeof window !== 'undefined') {
                  window.location.href = '/admin';
                }
              }}
            >
              Return to Dashboard
            </Button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
