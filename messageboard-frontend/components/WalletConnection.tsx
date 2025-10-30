"use client";

import { WalletState, WalletActions } from "@/hooks/wallet/WalletTypes";

interface WalletConnectionProps {
  wallet: WalletState & WalletActions;
}

export function WalletConnection({ wallet }: WalletConnectionProps) {
  return (
    <div className="flex items-center justify-center h-full">
      <div className="text-center glass p-8 rounded-xl max-w-md animate-fadeIn">
        <div className="w-16 h-16 mx-auto mb-6 rounded-full bg-primary/20 flex items-center justify-center">
          <svg 
            className="w-8 h-8 text-primary" 
            fill="none" 
            stroke="currentColor" 
            viewBox="0 0 24 24"
          >
            <path 
              strokeLinecap="round" 
              strokeLinejoin="round" 
              strokeWidth={2} 
              d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" 
            />
          </svg>
        </div>
        
        <h2 className="text-2xl font-semibold mb-3 text-text-primary">
          Connect Your Wallet
        </h2>
        
        <p className="text-text-secondary mb-6">
          Connect your wallet to start posting and reading encrypted messages on the FHEVM Message Board.
        </p>

        {wallet.error && (
          <div className="bg-red-100 border border-red-300 text-red-700 px-4 py-3 rounded-md mb-4">
            <div className="flex items-center">
              <svg 
                className="w-4 h-4 mr-2" 
                fill="currentColor" 
                viewBox="0 0 20 20"
              >
                <path 
                  fillRule="evenodd" 
                  d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" 
                  clipRule="evenodd" 
                />
              </svg>
              <span className="text-sm">{wallet.error}</span>
            </div>
          </div>
        )}

        <button
          onClick={() => wallet.connect()}
          disabled={!wallet.connect}
          className="glass-button px-6 py-3 rounded-lg font-medium text-white bg-primary hover:bg-primary/90 
                   disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 
                   focus:outline-none focus:ring-2 focus:ring-primary/50 focus:ring-offset-2"
        >
          Connect Wallet
        </button>

        <div className="mt-6 text-xs text-text-secondary">
          <p>Supported wallets: MetaMask and other EIP-6963 compatible wallets</p>
        </div>
      </div>
    </div>
  );
}


