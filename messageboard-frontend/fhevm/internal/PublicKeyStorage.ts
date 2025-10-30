type FhevmStoredPublicKey = {
  publicKeyId: string;
  publicKey: Uint8Array;
};

type FhevmStoredPublicParams = {
  publicParamsId: string;
  publicParams: Uint8Array;
};

type FhevmInstanceConfigPublicKey = {
  data: Uint8Array | null;
  id: string | null;
};

type FhevmInstanceConfigPublicParams = {
  "2048": {
    publicParamsId: string;
    publicParams: Uint8Array;
  };
};

// Simple in-memory storage for development
// In production, this should use IndexedDB
const publicKeyMemoryStorage = new Map<string, FhevmStoredPublicKey>();
const publicParamsMemoryStorage = new Map<string, FhevmStoredPublicParams>();

function arrayToBase64(array: Uint8Array): string {
  return btoa(String.fromCharCode(...array));
}

function base64ToArray(base64: string): Uint8Array {
  return Uint8Array.from(atob(base64), c => c.charCodeAt(0));
}

function tryGetFromLocalStorage(key: string): any {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const stored = localStorage.getItem(key);
      return stored ? JSON.parse(stored) : null;
    }
  } catch (error) {
    console.warn('Failed to read from localStorage:', error);
  }
  return null;
}

function trySetToLocalStorage(key: string, value: any): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      localStorage.setItem(key, JSON.stringify(value));
    }
  } catch (error) {
    console.warn('Failed to write to localStorage:', error);
  }
}

function assertFhevmStoredPublicKey(
  value: unknown
): asserts value is FhevmStoredPublicKey | null {
  if (typeof value !== "object") {
    throw new Error(`FhevmStoredPublicKey must be an object`);
  }
  if (value === null) {
    return;
  }
  if (!("publicKeyId" in value)) {
    throw new Error(`FhevmStoredPublicKey.publicKeyId does not exist`);
  }
  if (typeof value.publicKeyId !== "string") {
    throw new Error(`FhevmStoredPublicKey.publicKeyId must be a string`);
  }
  if (!("publicKey" in value)) {
    throw new Error(`FhevmStoredPublicKey.publicKey does not exist`);
  }
  if (!(value.publicKey instanceof Uint8Array)) {
    throw new Error(`FhevmStoredPublicKey.publicKey must be a Uint8Array`);
  }
}

function assertFhevmStoredPublicParams(
  value: unknown
): asserts value is FhevmStoredPublicParams | null {
  if (typeof value !== "object") {
    throw new Error(`FhevmStoredPublicParams must be an object`);
  }
  if (value === null) {
    return;
  }
  if (!("publicParamsId" in value)) {
    throw new Error(`FhevmStoredPublicParams.publicParamsId does not exist`);
  }
  if (typeof value.publicParamsId !== "string") {
    throw new Error(`FhevmStoredPublicParams.publicParamsId must be a string`);
  }
  if (!("publicParams" in value)) {
    throw new Error(`FhevmStoredPublicParams.publicParams does not exist`);
  }
  if (!(value.publicParams instanceof Uint8Array)) {
    throw new Error(
      `FhevmStoredPublicParams.publicParams must be a Uint8Array`
    );
  }
}

export async function publicKeyStorageGet(aclAddress: `0x${string}`): Promise<{
  publicKey?: FhevmInstanceConfigPublicKey;
  publicParams: FhevmInstanceConfigPublicParams | null;
}> {
  // Try memory storage first
  let storedPublicKey = publicKeyMemoryStorage.get(aclAddress);
  let storedPublicParams = publicParamsMemoryStorage.get(aclAddress);

  // If not in memory, try localStorage with serialization
  if (!storedPublicKey) {
    const stored = tryGetFromLocalStorage(`fhevm_publickey_${aclAddress}`);
    if (stored) {
      try {
        storedPublicKey = {
          publicKeyId: stored.publicKeyId,
          publicKey: base64ToArray(stored.publicKeyBase64)
        };
        // Cache in memory
        publicKeyMemoryStorage.set(aclAddress, storedPublicKey);
      } catch (error) {
        console.warn('Failed to deserialize stored public key:', error);
      }
    }
  }

  if (!storedPublicParams) {
    const stored = tryGetFromLocalStorage(`fhevm_publicparams_${aclAddress}`);
    if (stored) {
      try {
        storedPublicParams = {
          publicParamsId: stored.publicParamsId,
          publicParams: base64ToArray(stored.publicParamsBase64)
        };
        // Cache in memory
        publicParamsMemoryStorage.set(aclAddress, storedPublicParams);
      } catch (error) {
        console.warn('Failed to deserialize stored public params:', error);
      }
    }
  }

  const publicKeyData = storedPublicKey?.publicKey;
  const publicKeyId = storedPublicKey?.publicKeyId;
  const publicParams = storedPublicParams
    ? {
        "2048": storedPublicParams,
      }
    : null;

  let publicKey: FhevmInstanceConfigPublicKey | undefined = undefined;

  if (publicKeyId && publicKeyData) {
    publicKey = {
      id: publicKeyId,
      data: publicKeyData,
    };
  }

  return {
    ...(publicKey !== undefined && { publicKey }),
    publicParams,
  };
}

export async function publicKeyStorageSet(
  aclAddress: `0x${string}`,
  publicKey: FhevmStoredPublicKey | null,
  publicParams: FhevmStoredPublicParams | null
) {
  assertFhevmStoredPublicKey(publicKey);
  assertFhevmStoredPublicParams(publicParams);

  // Store in memory
  if (publicKey) {
    publicKeyMemoryStorage.set(aclAddress, publicKey);
    
    // Also try to persist to localStorage
    trySetToLocalStorage(`fhevm_publickey_${aclAddress}`, {
      publicKeyId: publicKey.publicKeyId,
      publicKeyBase64: arrayToBase64(publicKey.publicKey)
    });
  }

  if (publicParams) {
    publicParamsMemoryStorage.set(aclAddress, publicParams);
    
    // Also try to persist to localStorage
    trySetToLocalStorage(`fhevm_publicparams_${aclAddress}`, {
      publicParamsId: publicParams.publicParamsId,
      publicParamsBase64: arrayToBase64(publicParams.publicParams)
    });
  }
}


