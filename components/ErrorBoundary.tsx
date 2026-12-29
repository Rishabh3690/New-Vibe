"use client";

import React from "react";
import { AlertIcon, ResetIcon } from "./Icons";

interface ErrorBoundaryProps {
  children: React.ReactNode;
  scopeName?: string;
  onReset?: () => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export default class ErrorBoundary extends React.Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, message: "" };
  }

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    const msg =
      error instanceof Error && error.message
        ? error.message
        : "Something went wrong displaying this view.";
    return { hasError: true, message: msg };
  }

  componentDidCatch(): void {
    // Contained by fallback UI
  }

  private handleRetry = () => {
    this.setState({ hasError: false, message: "" });
    if (this.props.onReset) {
      this.props.onReset();
    }
  };

  render() {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          className="rounded-2xl vibe-glass p-6 flex flex-col items-center justify-center text-center gap-3 my-4"
        >
          <div className="w-9 h-9 rounded-lg bg-[#0A0F16] border border-white/[0.08] flex items-center justify-center text-amber-300">
            <AlertIcon size={18} />
          </div>
          <div className="max-w-md space-y-1">
            <h2 className="text-xs font-medium text-[#F4F7FA]">
              {this.props.scopeName
                ? `${this.props.scopeName} encountered an issue`
                : "Something went wrong"}
            </h2>
            <p className="text-[11px] text-[#8F9CAD]">{this.state.message}</p>
          </div>
          <button
            type="button"
            onClick={this.handleRetry}
            className="inline-flex items-center gap-1.5 px-3.5 h-8 text-[11px] font-medium text-[#140805] bg-[#FF6B4A] hover:bg-[#FF8B6F] rounded-lg transition-colors"
          >
            <ResetIcon size={13} />
            <span>Reload view</span>
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
