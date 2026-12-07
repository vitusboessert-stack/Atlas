import React from 'react';
import { AtlasLogo } from './AtlasLogo';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  State
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'Ein unerwarteter Fehler ist aufgetreten.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-black text-white flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-2xl bg-[#111114] border border-white/10 p-6 space-y-4">
            <div className="flex items-center gap-3">
              <AtlasLogo size={36} />
              <div>
                <h1 className="text-lg font-bold">Atlas Systemhinweis</h1>
                <p className="text-xs text-zinc-400">Datenbank- oder Sitzungsfehler</p>
              </div>
            </div>
            <p className="text-sm text-zinc-300 break-words">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full min-h-[44px] rounded-xl bg-[#0A84FF] text-white text-sm font-semibold hover:bg-[#0A84FF]/90 transition-colors"
            >
              App neu laden
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
