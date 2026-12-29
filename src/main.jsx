import React from 'react';
import ReactDOM from 'react-dom/client';
import App from '@/App';
import '@/styles/index.css';
import { enableOffline } from '@/utils/offline';

if (import.meta.env.PROD) enableOffline();

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  render() {
    if (this.state.error) {
      return (
        <div className="max-w-md mx-auto min-h-screen bg-light-background flex flex-col items-center justify-center p-6 text-center gap-4">
          <h1 className="font-headline text-headline-md text-light-on-surface">
            Something went wrong
          </h1>
          <p className="font-body text-body-sm text-light-on-surface-variant break-all">
            {String(this.state.error?.message || this.state.error)}
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="rounded-full bg-light-primary text-light-on-primary px-6 py-3 font-label text-label-lg"
          >
            Reload App
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </React.StrictMode>
);
