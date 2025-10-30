import { ethers } from "ethers";
import {
  EIP712Type,
  FhevmDecryptionSignatureType,
  FhevmInstance,
} from "./fhevmTypes";
import { GenericStringStorage } from "./GenericStringStorage";

function _timestampNow(): number {
  return Math.floor(Date.now() / 1000);
}

class FhevmDecryptionSignatureStorageKey {
  #contractAddresses: `0x${string}`[];
  #userAddress: `0x${string}`;
  #publicKey: string | undefined;
  #key: string;

  constructor(
    instance: FhevmInstance,
    contractAddresses: string[],
    userAddress: string,
    publicKey?: string
  ) {
    if (!ethers.isAddress(userAddress)) {
      throw new TypeError(`Invalid address ${userAddress}`);
    }

    const sortedContractAddresses = (
      contractAddresses as `0x${string}`[]
    ).sort();

    const emptyEIP712 = instance.createEIP712(
      publicKey ?? ethers.ZeroAddress,
      sortedContractAddresses,
      0,
      0
    );

    try {
      const hash = ethers.TypedDataEncoder.hash(
        emptyEIP712.domain,
        { UserDecryptRequestVerification: emptyEIP712.types.UserDecryptRequestVerification },
        emptyEIP712.message
      );

      this.#contractAddresses = sortedContractAddresses;
      this.#userAddress = userAddress as `0x${string}`;

      this.#key = `${userAddress}:${hash}`;
    } catch (e) {
      console.log(e);
      throw e;
    }
  }

  get contractAddresses(): `0x${string}`[] {
    return this.#contractAddresses;
  }

  get userAddress(): `0x${string}` {
    return this.#userAddress;
  }

  get publicKey(): string | undefined {
    return this.#publicKey;
  }

  get key(): string {
    return this.#key;
  }
}

export class FhevmDecryptionSignature {
  #publicKey: string;
  #privateKey: string;
  #signature: string;
  #startTimestamp: number; // Unix timestamp in seconds
  #durationDays: number;
  #userAddress: `0x${string}`;
  #contractAddresses: `0x${string}`[];
  #eip712: EIP712Type;

  private constructor(parameters: FhevmDecryptionSignatureType) {
    if (!FhevmDecryptionSignature.checkIs(parameters)) {
      throw new TypeError("Invalid FhevmDecryptionSignatureType");
    }
    this.#publicKey = parameters.publicKey;
    this.#privateKey = parameters.privateKey;
    this.#signature = parameters.signature;
    this.#startTimestamp = parameters.startTimestamp;
    this.#durationDays = parameters.durationDays;
    this.#userAddress = parameters.userAddress;
    this.#contractAddresses = parameters.contractAddresses;
    this.#eip712 = parameters.eip712;
  }

  public get privateKey() {
    return this.#privateKey;
  }

  public get publicKey() {
    return this.#publicKey;
  }

  public get signature() {
    return this.#signature;
  }

  public get startTimestamp() {
    return this.#startTimestamp;
  }

  public get durationDays() {
    return this.#durationDays;
  }

  public get userAddress() {
    return this.#userAddress;
  }

  public get contractAddresses() {
    return this.#contractAddresses;
  }

  public get eip712() {
    return this.#eip712;
  }

  static checkIs(value: unknown): value is FhevmDecryptionSignatureType {
    if (!value || typeof value !== "object") {
      return false;
    }
    const obj = value as Partial<FhevmDecryptionSignatureType>;
    return (
      typeof obj.publicKey === "string" &&
      typeof obj.privateKey === "string" &&
      typeof obj.signature === "string" &&
      typeof obj.startTimestamp === "number" &&
      typeof obj.durationDays === "number" &&
      typeof obj.userAddress === "string" &&
      Array.isArray(obj.contractAddresses) &&
      obj.contractAddresses.every((addr) => typeof addr === "string") &&
      typeof obj.eip712 === "object" &&
      obj.eip712 !== null
    );
  }

  /**
   * Check if the signature is still valid based on time
   */
  isValid(): boolean {
    const now = _timestampNow();
    const expiryTime = this.#startTimestamp + this.#durationDays * 24 * 60 * 60;
    return now >= this.#startTimestamp && now < expiryTime;
  }

  /**
   * Get remaining validity time in seconds
   */
  getRemainingTime(): number {
    const now = _timestampNow();
    const expiryTime = this.#startTimestamp + this.#durationDays * 24 * 60 * 60;
    return Math.max(0, expiryTime - now);
  }

  /**
   * Convert to plain object for storage
   */
  toPlainObject(): FhevmDecryptionSignatureType {
    return {
      publicKey: this.#publicKey,
      privateKey: this.#privateKey,
      signature: this.#signature,
      startTimestamp: this.#startTimestamp,
      durationDays: this.#durationDays,
      userAddress: this.#userAddress,
      contractAddresses: [...this.#contractAddresses],
      eip712: this.#eip712,
    };
  }

  /**
   * Load signature from storage or create new one
   */
  static async loadOrSign(
    instance: FhevmInstance,
    contractAddresses: `0x${string}`[],
    signer: ethers.JsonRpcSigner,
    storage: GenericStringStorage
  ): Promise<FhevmDecryptionSignature | null> {
    try {
      const userAddress = await signer.getAddress();
      const storageKey = new FhevmDecryptionSignatureStorageKey(
        instance,
        contractAddresses,
        userAddress
      );

      // Try to load existing signature
      const stored = await storage.getItem(storageKey.key);
      if (stored) {
        try {
          const parsed = JSON.parse(stored);
          if (FhevmDecryptionSignature.checkIs(parsed)) {
            const sig = new FhevmDecryptionSignature(parsed);
            if (sig.isValid()) {
              return sig;
            }
          }
        } catch (e) {
          console.warn("Failed to parse stored signature:", e);
        }
      }

      // Create new signature
      const durationDays = 7; // 7 days validity
      const startTimestamp = _timestampNow();

      const { publicKey, privateKey } = instance.generateKeypair();
      const eip712 = instance.createEIP712(
        publicKey,
        contractAddresses,
        startTimestamp,
        durationDays
      );

      const signature = await signer.signTypedData(
        eip712.domain,
        { UserDecryptRequestVerification: eip712.types.UserDecryptRequestVerification },
        eip712.message
      );

      const sigData: FhevmDecryptionSignatureType = {
        publicKey,
        privateKey,
        signature,
        startTimestamp,
        durationDays,
        userAddress: userAddress as `0x${string}`,
        contractAddresses,
        eip712: {
          ...eip712,
          domain: {
            ...eip712.domain,
            verifyingContract: eip712.domain.verifyingContract as `0x${string}`,
          },
        },
      };

      const newSig = new FhevmDecryptionSignature(sigData);

      // Store for future use
      await storage.setItem(storageKey.key, JSON.stringify(sigData));

      return newSig;
    } catch (error) {
      console.error("Failed to load or create FHEVM decryption signature:", error);
      return null;
    }
  }

  /**
   * Clear stored signature
   */
  static async clearStored(
    instance: FhevmInstance,
    contractAddresses: `0x${string}`[],
    userAddress: string,
    storage: GenericStringStorage
  ): Promise<void> {
    try {
      const storageKey = new FhevmDecryptionSignatureStorageKey(
        instance,
        contractAddresses,
        userAddress
      );
      await storage.removeItem(storageKey.key);
    } catch (error) {
      console.error("Failed to clear stored signature:", error);
    }
  }
}
