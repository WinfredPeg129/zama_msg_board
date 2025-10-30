"use client";

import { useMemo } from "react";
import { GenericStringStorage, GenericStringInMemoryStorage } from "@/fhevm/GenericStringStorage";

/**
 * Hook that provides in-memory storage for FHEVM decryption signatures
 * This storage is cleared when the page is refreshed
 */
export function useInMemoryStorage(): GenericStringStorage {
  const storage = useMemo(() => new GenericStringInMemoryStorage(), []);
  return storage;
}


