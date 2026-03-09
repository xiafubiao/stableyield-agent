import { ConnectButton } from '@rainbow-me/rainbowkit';
import { useAccount } from 'wagmi';
import { Chat } from './components/Chat';
import { Dashboard } from './components/Dashboard';
import { useState } from 'react';

export function App() {
  const { address, isConnected } = useAccount();
  const [view, setView] = useState<'chat' | 'dashboard'>('chat');

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Header */}
      <header className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center gap-4">
              <h1 className="text-xl font-bold text-gray-900 dark:text-white">
                ✨ StableYield Agent
              </h1>
              <nav className="flex gap-2">
                <button
                  onClick={() => setView('chat')}
                  className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                    view === 'chat'
                      ? 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300'
                      : 'text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-700'
                  }`}
                >
                  💬 Chat
                </button>
                <button
                  onClick={() => setView('dashboard')}
                  className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                    view === 'dashboard'
                      ? 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300'
                      : 'text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-700'
                  }`}
                >
                  📊 Dashboard
                </button>
              </nav>
            </div>
            <ConnectButton />
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {!isConnected ? (
          <div className="text-center py-20">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
              Welcome to StableYield Agent
            </h2>
            <p className="text-gray-600 dark:text-gray-400 mb-8">
              Connect your wallet to start optimizing your stablecoin yields
            </p>
            <ConnectButton />
          </div>
        ) : (
          view === 'chat' ? <Chat /> : <Dashboard />
        )}
      </main>
    </div>
  );
}
