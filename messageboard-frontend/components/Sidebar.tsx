"use client";

import { WalletState, WalletActions } from "@/hooks/wallet/WalletTypes";
import { FhevmGoState } from "@/fhevm/useFhevm";

import { MessageFilter } from "./MessageBoardApp";

interface SidebarProps {
  wallet: WalletState & WalletActions;
  fhevm: {
    instance: any;
    status: FhevmGoState;
    error: Error | undefined;
  };
  messageBoard: {
    contractAddress?: string;
    messageCount: number;
    isDeployed?: boolean;
  };
  messageFilter: MessageFilter;
  onFilterChange: (filter: MessageFilter) => void;
}

export function Sidebar({ wallet, fhevm, messageBoard, messageFilter, onFilterChange }: SidebarProps) {
  const formatAddress = (address: string) => {
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  };

  const getChainName = (chainId: number) => {
    switch (chainId) {
      case 1: return "Ethereum";
      case 11155111: return "Sepolia";
      case 31337: return "Localhost";
      default: return `Chain ${chainId}`;
    }
  };

  const getFhevmStatusColor = (status: FhevmGoState) => {
    switch (status) {
      case "ready": return "text-green-500";
      case "loading": return "text-yellow-500";
      case "error": return "text-red-500";
      default: return "text-gray-500";
    }
  };

  const getFhevmStatusText = (status: FhevmGoState) => {
    switch (status) {
      case "ready": return "Ready";
      case "loading": return "Loading...";
      case "error": return "Error";
      default: return "Idle";
    }
  };

  return (
    <aside className="w-80 bg-surface/80 backdrop-blur-md border-r border-border flex flex-col">
      {/* Header */}
      <div className="p-6 border-b border-border">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-primary to-accent flex items-center justify-center">
            <svg 
              className="w-6 h-6 text-white" 
              fill="none" 
              stroke="currentColor" 
              viewBox="0 0 24 24"
            >
              <path 
                strokeLinecap="round" 
                strokeLinejoin="round" 
                strokeWidth={2} 
                d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" 
              />
            </svg>
          </div>
          <div>
            <h1 className="text-lg font-semibold text-text-primary">
              Message Board
            </h1>
            <p className="text-sm text-text-secondary">
              FHEVM Encrypted Messages
            </p>
          </div>
        </div>
      </div>

      {/* Wallet Status */}
      <div className="p-6 space-y-4">
        <div className="glass p-4 rounded-lg">
          <h3 className="text-sm font-medium text-text-primary mb-3">
            Wallet Status
          </h3>
          
          {wallet.isConnected ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs text-text-secondary">Address</span>
                <span className="text-xs font-mono text-text-primary">
                  {wallet.address ? formatAddress(wallet.address) : "—"}
                </span>
              </div>
              
              <div className="flex items-center justify-between">
                <span className="text-xs text-text-secondary">Network</span>
                <span className="text-xs text-text-primary">
                  {wallet.chainId ? getChainName(wallet.chainId) : "—"}
                </span>
              </div>
              
              <button
                onClick={wallet.disconnect}
                className="w-full text-xs px-3 py-2 bg-red-100 hover:bg-red-200 text-red-700 
                         rounded-md transition-colors duration-200"
              >
                Disconnect
              </button>
            </div>
          ) : (
            <div className="text-center">
              <div className="w-8 h-8 mx-auto mb-2 rounded-full bg-gray-200 flex items-center justify-center">
                <svg 
                  className="w-4 h-4 text-gray-500" 
                  fill="none" 
                  stroke="currentColor" 
                  viewBox="0 0 24 24"
                >
                  <path 
                    strokeLinecap="round" 
                    strokeLinejoin="round" 
                    strokeWidth={2} 
                    d="M12 9v3m0 0v3m0-3h3m-3 0H9m12 0a9 9 0 11-18 0 9 9 0 0118 0z" 
                  />
                </svg>
              </div>
              <p className="text-xs text-text-secondary mb-2">Not Connected</p>
              <button
                onClick={() => wallet.connect()}
                className="text-xs px-3 py-2 bg-primary hover:bg-primary/90 text-white 
                         rounded-md transition-colors duration-200"
              >
                Connect
              </button>
            </div>
          )}
        </div>

        {/* FHEVM Status */}
        <div className="glass p-4 rounded-lg">
          <h3 className="text-sm font-medium text-text-primary mb-3">
            FHEVM Status
          </h3>
          
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs text-text-secondary">Instance</span>
              <span className={`text-xs font-medium ${getFhevmStatusColor(fhevm.status)}`}>
                {getFhevmStatusText(fhevm.status)}
              </span>
            </div>
            
            {fhevm.error && (
              <div className="text-xs text-red-500 bg-red-50 p-2 rounded">
                Error: {fhevm.error.message}
              </div>
            )}
          </div>
        </div>

        {/* Contract Status */}
        <div className="glass p-4 rounded-lg">
          <h3 className="text-sm font-medium text-text-primary mb-3">
            Contract Status
          </h3>
          
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs text-text-secondary">Deployed</span>
              <div className="flex items-center space-x-1">
                <div className={`w-2 h-2 rounded-full ${
                  messageBoard.isDeployed ? 'bg-green-500' : 'bg-red-500'
                }`}></div>
                <span className="text-xs text-text-primary">
                  {messageBoard.isDeployed ? 'Yes' : 'No'}
                </span>
              </div>
            </div>
            
            {messageBoard.contractAddress && (
              <div className="flex items-center justify-between">
                <span className="text-xs text-text-secondary">Address</span>
                <span className="text-xs font-mono text-text-primary">
                  {formatAddress(messageBoard.contractAddress)}
                </span>
              </div>
            )}
            
            <div className="flex items-center justify-between">
              <span className="text-xs text-text-secondary">Messages</span>
              <span className="text-xs font-medium text-text-primary">
                {messageBoard.messageCount}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <div className="flex-1 p-6">
        <div className="glass p-4 rounded-lg">
          <h3 className="text-sm font-medium text-text-primary mb-3">
            Navigation
          </h3>
          
          <nav className="space-y-2">
            <button 
              onClick={() => onFilterChange("all")}
              className={`w-full text-left px-3 py-2 text-sm rounded-md transition-colors ${
                messageFilter === "all"
                  ? "bg-primary/20 text-text-primary font-medium"
                  : "text-text-secondary hover:bg-primary/10"
              }`}
            >
              📝 All Messages
            </button>
            <button 
              onClick={() => onFilterChange("my")}
              className={`w-full text-left px-3 py-2 text-sm rounded-md transition-colors ${
                messageFilter === "my"
                  ? "bg-primary/20 text-text-primary font-medium"
                  : "text-text-secondary hover:bg-primary/10"
              }`}
            >
              👤 My Messages
            </button>
            <button 
              onClick={() => onFilterChange("accessible")}
              className={`w-full text-left px-3 py-2 text-sm rounded-md transition-colors ${
                messageFilter === "accessible"
                  ? "bg-primary/20 text-text-primary font-medium"
                  : "text-text-secondary hover:bg-primary/10"
              }`}
            >
              🔓 Accessible Messages
            </button>
          </nav>
        </div>
      </div>

      {/* Footer */}
      <div className="p-6 border-t border-border">
        <div className="text-xs text-text-secondary text-center">
          <p>FHEVM Message Board v1.0</p>
          <p className="mt-1">Powered by Zama FHEVM</p>
        </div>
      </div>
    </aside>
  );
}
