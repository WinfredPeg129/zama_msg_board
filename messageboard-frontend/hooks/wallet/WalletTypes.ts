import { ethers } from "ethers";

export interface Eip6963ProviderInfo {
  uuid: string;
  name: string;
  icon: string;
  rdns: string;
}

export interface Eip6963ProviderDetail {
  info: Eip6963ProviderInfo;
  provider: ethers.Eip1193Provider;
}

export interface Eip6963AnnounceProviderEvent extends CustomEvent {
  type: "eip6963:announceProvider";
  detail: Eip6963ProviderDetail;
}

export interface WalletState {
  isConnected: boolean;
  address: string | undefined;
  chainId: number | undefined;
  provider: ethers.Eip1193Provider | undefined;
  signer: ethers.JsonRpcSigner | undefined;
  error: string | undefined;
}

export interface WalletActions {
  connect: (providerUuid?: string) => Promise<void>;
  disconnect: () => void;
  switchChain: (chainId: number) => Promise<void>;
}


