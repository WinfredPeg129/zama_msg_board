"use client";

import { ethers } from "ethers";
import { useCallback, useEffect, useRef, useState } from "react";
import { WalletState, WalletActions, Eip6963ProviderDetail } from "./WalletTypes";

// Simple localStorage wrapper with error handling
const storage = {
  get: (key: string): string | null => {
    try {
      if (typeof window !== 'undefined') {
        return localStorage.getItem(key);
      }
    } catch (error) {
      console.warn('Failed to read from localStorage:', error);
    }
    return null;
  },
  set: (key: string, value: string): void => {
    try {
      if (typeof window !== 'undefined') {
        localStorage.setItem(key, value);
      }
    } catch (error) {
      console.warn('Failed to write to localStorage:', error);
    }
  },
  remove: (key: string): void => {
    try {
      if (typeof window !== 'undefined') {
        localStorage.removeItem(key);
      }
    } catch (error) {
      console.warn('Failed to remove from localStorage:', error);
    }
  },
};

export function useWallet(): WalletState & WalletActions {
  const [isConnected, setIsConnected] = useState(false);
  const [address, setAddress] = useState<string | undefined>(undefined);
  const [chainId, setChainId] = useState<number | undefined>(undefined);
  const [provider, setProvider] = useState<ethers.Eip1193Provider | undefined>(undefined);
  const [signer, setSigner] = useState<ethers.JsonRpcSigner | undefined>(undefined);
  const [error, setError] = useState<string | undefined>(undefined);

  const providerRef = useRef<ethers.Eip1193Provider | undefined>(undefined);
  const signerRef = useRef<ethers.JsonRpcSigner | undefined>(undefined);
  const addressRef = useRef<string | undefined>(undefined);
  const chainIdRef = useRef<number | undefined>(undefined);

  // Discover EIP-6963 providers
  const [availableProviders, setAvailableProviders] = useState<Eip6963ProviderDetail[]>([]);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const providers: Record<string, Eip6963ProviderDetail> = {};

    function handleAnnouncement(event: any) {
      if (event.detail) {
        providers[event.detail.info.uuid] = event.detail;
        setAvailableProviders(Object.values(providers));
      }
    }

    window.addEventListener("eip6963:announceProvider", handleAnnouncement);

    // Request providers to announce themselves
    window.dispatchEvent(new Event("eip6963:requestProvider"));

    return () => {
      window.removeEventListener("eip6963:announceProvider", handleAnnouncement);
    };
  }, []);

  // Auto-reconnect on page load - 静默检测，不弹出连接请求
  useEffect(() => {
    const wasConnected = storage.get('wallet.connected') === 'true';
    const lastProviderUuid = storage.get('wallet.lastProviderUuid');
    const lastAddress = storage.get('wallet.lastAddress');
    const lastChainId = storage.get('wallet.lastChainId');

    if (wasConnected && lastAddress) {
      // 等待 providers 加载完成后静默检测
      const timer = setTimeout(async () => {
        if (availableProviders.length > 0) {
          // 优先使用保存的 UUID，如果找不到则按名称匹配
          let savedProvider = availableProviders.find(p => p.info.uuid === lastProviderUuid);
          
          // 如果 UUID 匹配失败，尝试按名称匹配（MetaMask 等）
          if (!savedProvider && lastProviderUuid) {
            // 从 UUID 中提取可能的名称信息，或使用常见的钱包名称
            const commonNames = ['MetaMask', 'Coinbase Wallet', 'WalletConnect'];
            savedProvider = availableProviders.find(p => 
              commonNames.some(name => p.info.name.toLowerCase().includes(name.toLowerCase()))
            );
          }
          
          if (savedProvider) {
            try {
              // 静默检测：使用 eth_accounts（不弹出请求）
              const accounts = await savedProvider.provider.request({
                method: 'eth_accounts'
              }) as string[];

              if (accounts.length > 0 && accounts[0].toLowerCase() === lastAddress.toLowerCase()) {
                // 账户匹配，恢复连接（无论当前是否已连接）
                const chainIdHex = await savedProvider.provider.request({ 
                  method: 'eth_chainId' 
                }) as string;
                const networkChainId = parseInt(chainIdHex, 16);

                setProvider(savedProvider.provider);
                setAddress(accounts[0]);
                setChainId(networkChainId);
                setIsConnected(true);

                providerRef.current = savedProvider.provider;
                addressRef.current = accounts[0];
                chainIdRef.current = networkChainId;

                // 更新存储信息（包括新的 UUID）
                storage.set('wallet.connected', 'true');
                storage.set('wallet.lastProviderUuid', savedProvider.info.uuid);
                storage.set('wallet.lastAddress', accounts[0]);
                storage.set('wallet.lastChainId', networkChainId.toString());

                // 创建 signer
                try {
                  const ethersProvider = new ethers.BrowserProvider(savedProvider.provider);
                  const newSigner = await ethersProvider.getSigner(accounts[0]);
                  setSigner(newSigner);
                  signerRef.current = newSigner;
                } catch (error) {
                  console.error('Failed to create signer during reconnect:', error);
                }

                console.log('Wallet reconnected silently:', accounts[0], 'with provider:', savedProvider.info.name);
              } else {
                // 账户不匹配，清理并断开
                console.log('Account mismatch, disconnecting');
                setIsConnected(false);
                setAddress(undefined);
                setChainId(undefined);
                setProvider(undefined);
                setSigner(undefined);
                setError(undefined);
                providerRef.current = undefined;
                signerRef.current = undefined;
                addressRef.current = undefined;
                chainIdRef.current = undefined;
                storage.remove('wallet.connected');
                storage.remove('wallet.lastProviderUuid');
                storage.remove('wallet.lastAddress');
                storage.remove('wallet.lastChainId');
              }
            } catch (error) {
              console.error('Failed to auto-reconnect:', error);
              setIsConnected(false);
              setAddress(undefined);
              setChainId(undefined);
              setProvider(undefined);
              setSigner(undefined);
              setError(undefined);
              providerRef.current = undefined;
              signerRef.current = undefined;
              addressRef.current = undefined;
              chainIdRef.current = undefined;
              storage.remove('wallet.connected');
              storage.remove('wallet.lastProviderUuid');
              storage.remove('wallet.lastAddress');
              storage.remove('wallet.lastChainId');
            }
          } else {
            // provider 未找到，清理
            console.log('Provider not found, disconnecting. Available providers:', availableProviders.map(p => p.info.name));
            setIsConnected(false);
            setAddress(undefined);
            setChainId(undefined);
            setProvider(undefined);
            setSigner(undefined);
            setError(undefined);
            providerRef.current = undefined;
            signerRef.current = undefined;
            addressRef.current = undefined;
            chainIdRef.current = undefined;
            storage.remove('wallet.connected');
            storage.remove('wallet.lastProviderUuid');
            storage.remove('wallet.lastAddress');
            storage.remove('wallet.lastChainId');
          }
        }
      }, 100);

      return () => clearTimeout(timer);
    }
  }, [availableProviders]);

  // Event listeners for provider changes
  useEffect(() => {
    if (!provider) return;

    const handleAccountsChanged = (accounts: string[]) => {
      console.log('Accounts changed:', accounts);
      if (accounts.length === 0) {
        disconnect();
      } else if (accounts[0] !== addressRef.current) {
        setAddress(accounts[0]);
        addressRef.current = accounts[0];
        storage.set('wallet.lastAddress', accounts[0]);
        updateSigner(accounts[0]);
      }
    };

    const handleChainChanged = (chainId: string) => {
      const newChainId = parseInt(chainId, 16);
      console.log('Chain changed:', newChainId);
      setChainId(newChainId);
      chainIdRef.current = newChainId;
      storage.set('wallet.lastChainId', newChainId.toString());
    };

    const handleConnect = (connectInfo: { chainId: string }) => {
      console.log('Connected:', connectInfo);
      const newChainId = parseInt(connectInfo.chainId, 16);
      setChainId(newChainId);
    };

    const handleDisconnect = () => {
      console.log('Disconnected');
      disconnect();
    };

    // Type assertion for event listener methods
    const providerEvents = provider as any;
    
    providerEvents.on('accountsChanged', handleAccountsChanged);
    providerEvents.on('chainChanged', handleChainChanged);
    providerEvents.on('connect', handleConnect);
    providerEvents.on('disconnect', handleDisconnect);

    return () => {
      try {
        providerEvents.removeListener('accountsChanged', handleAccountsChanged);
        providerEvents.removeListener('chainChanged', handleChainChanged);
        providerEvents.removeListener('connect', handleConnect);
        providerEvents.removeListener('disconnect', handleDisconnect);
      } catch (error) {
        console.warn('Error removing event listeners:', error);
      }
    };
  }, [provider]);

  const updateSigner = useCallback(async (account: string) => {
    if (!providerRef.current) return;

    try {
      const ethersProvider = new ethers.BrowserProvider(providerRef.current);
      const newSigner = await ethersProvider.getSigner(account);
      setSigner(newSigner);
      signerRef.current = newSigner;
    } catch (error) {
      console.error('Failed to create signer:', error);
      setError('Failed to create signer');
    }
  }, []);

  const connect = useCallback(async (providerUuid?: string) => {
    try {
      setError(undefined);

      // Find provider
      let targetProvider: Eip6963ProviderDetail | undefined;

      if (providerUuid) {
        targetProvider = availableProviders.find(p => p.info.uuid === providerUuid);
      } else {
        // Use MetaMask if available, otherwise first available
        targetProvider = availableProviders.find(p => p.info.name.toLowerCase().includes('metamask')) 
                      || availableProviders[0];
      }

      if (!targetProvider) {
        throw new Error('No wallet provider available');
      }

      const eip1193Provider = targetProvider.provider;

      // Request account access
      const accounts = await eip1193Provider.request({
        method: 'eth_requestAccounts',
      }) as string[];

      if (accounts.length === 0) {
        throw new Error('No accounts returned');
      }

      const account = accounts[0];
      const chainIdHex = await eip1193Provider.request({ 
        method: 'eth_chainId' 
      }) as string;
      const networkChainId = parseInt(chainIdHex, 16);

      // Update state
      setProvider(eip1193Provider);
      setAddress(account);
      setChainId(networkChainId);
      setIsConnected(true);

      // Update refs
      providerRef.current = eip1193Provider;
      addressRef.current = account;
      chainIdRef.current = networkChainId;

      // Store connection info
      storage.set('wallet.connected', 'true');
      storage.set('wallet.lastProviderUuid', targetProvider.info.uuid);
      storage.set('wallet.lastAddress', account);
      storage.set('wallet.lastChainId', networkChainId.toString());

      // Create signer
      await updateSigner(account);

      console.log('Connected to wallet:', account, 'on chain:', networkChainId);
    } catch (error: any) {
      console.error('Failed to connect wallet:', error);
      setError(error.message || 'Failed to connect wallet');
      disconnect();
    }
  }, [availableProviders, updateSigner]);

  const disconnect = useCallback(() => {
    setIsConnected(false);
    setAddress(undefined);
    setChainId(undefined);
    setProvider(undefined);
    setSigner(undefined);
    setError(undefined);

    providerRef.current = undefined;
    signerRef.current = undefined;
    addressRef.current = undefined;
    chainIdRef.current = undefined;

    // Clear storage
    storage.remove('wallet.connected');
    storage.remove('wallet.lastProviderUuid');
    storage.remove('wallet.lastAddress');
    storage.remove('wallet.lastChainId');

    console.log('Wallet disconnected');
  }, []);

  const switchChain = useCallback(async (targetChainId: number) => {
    if (!provider) {
      throw new Error('No wallet connected');
    }

    try {
      await provider.request({
        method: 'wallet_switchEthereumChain',
        params: [{ chainId: `0x${targetChainId.toString(16)}` }],
      });
    } catch (error: any) {
      console.error('Failed to switch chain:', error);
      setError(`Failed to switch to chain ${targetChainId}: ${error.message}`);
      throw error;
    }
  }, [provider]);

  return {
    isConnected,
    address,
    chainId,
    provider,
    signer,
    error,
    connect,
    disconnect,
    switchChain,
  };
}
