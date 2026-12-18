import { Component, type ErrorInfo, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

try {
  registerSW({
    immediate: true,
    onRegisterError() {
      // Non-fatal in restricted iOS WebViews or Private Browsing
    },
  });
} catch {
  // Ignore SW registration failures in restricted environments
}

interface ErrorBoundaryState {
  hasError: boolean;
}

class AppErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Application render error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#09090B] text-zinc-100 flex flex-col items-center justify-center p-6 text-center space-y-4">
          <h1 className="font-display text-2xl font-semibold">Katha Swar by Pratham Dulal</h1>
          <p className="text-sm text-zinc-400 max-w-sm">
            Something interrupted loading on this browser. Tap below to reload the studio.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="h-10 px-5 rounded-lg bg-rose-600 text-sm font-medium text-white cursor-pointer"
          >
            Reload Studio
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

createRoot(document.getElementById('root')!).render(
  <AppErrorBoundary>
    <App />
  </AppErrorBoundary>
);
