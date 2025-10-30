"use client";

import { WalletState, WalletActions } from "@/hooks/wallet/WalletTypes";
import { FhevmGoState } from "@/fhevm/useFhevm";

interface StatusBarProps {
  wallet: WalletState & WalletActions;
  fhevm: {
    instance: any;
    status: FhevmGoState;
    error: Error | undefined;
  };
  messageBoard: {
    message: string;
    isLoadingMessages: boolean;
    isPostingMessage: boolean;
    isDecrypting: boolean;
  };
}

export function StatusBar({ wallet, fhevm, messageBoard }: StatusBarProps) {
  const getStatusIcon = () => {
    if (messageBoard.isPostingMessage) {
      return (
        <div className="flex items-center space-x-2 text-blue-600">
          <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
          <span>Posting message...</span>
        </div>
      );
    }
    
    if (messageBoard.isDecrypting) {
      return (
        <div className="flex items-center space-x-2 text-purple-600">
          <div className="w-4 h-4 border-2 border-purple-600 border-t-transparent rounded-full animate-spin"></div>
          <span>Decrypting...</span>
        </div>
      );
    }
    
    if (messageBoard.isLoadingMessages) {
      return (
        <div className="flex items-center space-x-2 text-cyan-600">
          <div className="w-4 h-4 border-2 border-cyan-600 border-t-transparent rounded-full animate-spin"></div>
          <span>Loading messages...</span>
        </div>
      );
    }
    
    if (!wallet.isConnected) {
      return (
        <div className="flex items-center space-x-2 text-gray-500">
          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M3 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z" clipRule="evenodd" />
          </svg>
          <span>Wallet not connected</span>
        </div>
      );
    }
    
    if (fhevm.status !== "ready") {
      return (
        <div className="flex items-center space-x-2 text-yellow-600">
          <div className="w-4 h-4 border-2 border-yellow-600 border-t-transparent rounded-full animate-spin"></div>
          <span>Initializing FHEVM...</span>
        </div>
      );
    }

    return (
      <div className="flex items-center space-x-2 text-green-600">
        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
          <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
        </svg>
        <span>Ready</span>
      </div>
    );
  };

  return (
    <div className="bg-surface/60 backdrop-blur-sm border-b border-border px-6 py-3">
      <div className="flex items-center justify-between">
        {/* Status */}
        <div className="flex items-center space-x-4">
          {getStatusIcon()}
          
          {messageBoard.message && (
            <div className="text-sm text-text-secondary">
              {messageBoard.message}
            </div>
          )}
        </div>

        {/* Network Info */}
        <div className="flex items-center space-x-4 text-sm text-text-secondary">
          {wallet.chainId && (
            <div className="flex items-center space-x-2">
              <div className="w-2 h-2 rounded-full bg-green-500"></div>
              <span>
                {wallet.chainId === 31337 ? "Local" : 
                 wallet.chainId === 11155111 ? "Sepolia" : 
                 `Chain ${wallet.chainId}`}
              </span>
            </div>
          )}
          
          {fhevm.status === "ready" && (
            <div className="flex items-center space-x-2">
              <svg className="w-4 h-4 text-green-500" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M2.166 4.999A11.954 11.954 0 0010 1.944 11.954 11.954 0 0017.834 5c.11.65.166 1.32.166 2.001 0 5.225-3.34 9.67-8 11.317C5.34 16.67 2 12.225 2 7c0-.682.057-1.35.166-2.001zm11.541 3.708a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
              <span>FHEVM</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}


