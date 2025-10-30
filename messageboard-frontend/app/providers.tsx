"use client";

import { createContext, useContext, ReactNode } from "react";
import { useWallet } from "@/hooks/wallet/useWallet";
import { useFhevm } from "@/fhevm/useFhevm";
import { useInMemoryStorage } from "@/hooks/useInMemoryStorage";

// Mock chains configuration for local development
const initialMockChains = {
  31337: "http://localhost:8545",
} as const;

interface AppContextValue {
  // Wallet state
  wallet: ReturnType<typeof useWallet>;
  
  // FHEVM state
  fhevm: ReturnType<typeof useFhevm>;
  
  // Storage for FHEVM signatures
  storage: ReturnType<typeof useInMemoryStorage>;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

export function AppProviders({ children }: { children: ReactNode }) {
  // Initialize wallet connection
  const wallet = useWallet();
  
  // Initialize FHEVM with wallet provider
  const fhevm = useFhevm({
    provider: wallet.provider,
    chainId: wallet.chainId,
    enabled: wallet.isConnected,
    initialMockChains,
  });
  
  // Initialize storage for FHEVM decryption signatures
  const storage = useInMemoryStorage();
  
  const contextValue: AppContextValue = {
    wallet,
    fhevm,
    storage,
  };

  return (
    <AppContext.Provider value={contextValue}>
      {children}
    </AppContext.Provider>
  );
}

export function useAppContext() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error("useAppContext must be used within AppProviders");
  }
  return context;
}


