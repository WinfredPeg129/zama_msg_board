"use client";

import { useRef, useMemo, useState } from "react";
import { BrowserProvider } from "ethers";
import { useAppContext } from "@/app/providers";
import { useMessageBoard } from "@/hooks/useMessageBoard";
import { WalletConnection } from "./WalletConnection";
import { MessageList } from "./MessageList";
import { MessageForm } from "./MessageForm";
import { Sidebar } from "./Sidebar";
import { StatusBar } from "./StatusBar";
import { AlertDialog } from "./AlertDialog";

export type MessageFilter = "all" | "my" | "accessible";

export function MessageBoardApp() {
  const { wallet, fhevm, storage } = useAppContext();
  const [messageFilter, setMessageFilter] = useState<MessageFilter>("all");

  // Create refs for stable comparison functions
  const sameChainRef = useRef((chainId: number | undefined) => 
    chainId === wallet.chainId
  );
  const sameSignerRef = useRef((signer: any) => 
    signer === wallet.signer
  );

  // Memoize BrowserProvider to prevent re-creation
  const browserProvider = useMemo(() => {
    return wallet.provider ? new BrowserProvider(wallet.provider) : undefined;
  }, [wallet.provider]);

  // Initialize message board hook
  const messageBoard = useMessageBoard({
    instance: fhevm.instance,
    fhevmDecryptionSignatureStorage: storage,
    eip1193Provider: wallet.provider,
    chainId: wallet.chainId,
    ethersSigner: wallet.signer,
    ethersReadonlyProvider: browserProvider,
    sameChain: sameChainRef,
    sameSigner: sameSignerRef,
  });

  return (
    <div className="min-h-screen bg-gradient-to-br from-teal-50 via-green-50 to-cyan-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900">
      {/* Background decorative elements */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-72 h-72 bg-primary/10 rounded-full filter blur-3xl animate-pulse"></div>
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-accent/10 rounded-full filter blur-3xl animate-pulse delay-1000"></div>
      </div>
      
      <div className="relative flex h-screen">
        {/* Sidebar */}
        <Sidebar 
          wallet={wallet}
          fhevm={fhevm}
          messageBoard={messageBoard}
          messageFilter={messageFilter}
          onFilterChange={setMessageFilter}
        />
        
        {/* Main Content */}
        <div className="flex-1 flex flex-col">
          {/* Top Status Bar */}
          <StatusBar 
            wallet={wallet}
            fhevm={fhevm}
            messageBoard={messageBoard}
          />
          
          {/* Content Area */}
          <main className="flex-1 p-6 overflow-hidden">
            {!wallet.isConnected ? (
              <WalletConnection wallet={wallet} />
            ) : !messageBoard.isDeployed ? (
              <div className="flex items-center justify-center h-full">
                <div className="text-center glass p-8 rounded-xl max-w-md">
                  <div className="text-6xl mb-4">⚠️</div>
                  <h2 className="text-xl font-semibold mb-2 text-text-primary">
                    Contract Not Deployed
                  </h2>
                  <p className="text-text-secondary mb-4">
                    MessageBoard contract is not deployed on chain {wallet.chainId}
                  </p>
                  <div className="text-sm text-text-secondary">
                    <p>To deploy locally:</p>
                    <ol className="list-decimal list-inside mt-2 space-y-1 text-left">
                      <li>Start Hardhat node</li>
                      <li>Deploy MessageBoard contract</li>
                      <li>Refresh this page</li>
                    </ol>
                  </div>
                </div>
              </div>
            ) : (
              <div className="h-full flex flex-col space-y-6">
                {/* Message Form */}
                <MessageForm messageBoard={messageBoard} />
                
                {/* Messages List */}
                <div className="flex-1 overflow-hidden">
                  <MessageList 
                    messageBoard={messageBoard} 
                    wallet={wallet}
                    filter={messageFilter}
                  />
                </div>
              </div>
            )}
          </main>
        </div>
      </div>

      {/* Alert Dialog */}
      {messageBoard.alert && messageBoard.clearAlert && (
        <AlertDialog
          isOpen={!!messageBoard.alert}
          onClose={messageBoard.clearAlert}
          title={messageBoard.alert.title}
          message={messageBoard.alert.message}
          type={messageBoard.alert.type}
        />
      )}
    </div>
  );
}
