"use client";

import { ethers } from "ethers";
import {
  RefObject,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { FhevmInstance } from "@/fhevm/fhevmTypes";
import { FhevmDecryptionSignature } from "@/fhevm/FhevmDecryptionSignature";
import { GenericStringStorage } from "@/fhevm/GenericStringStorage";

// Auto-generated ABI and addresses (will be created by genabi.mjs)
import { MessageBoardAddresses } from "@/abi/MessageBoardAddresses";
import { MessageBoardABI } from "@/abi/MessageBoardABI";

export type MessageInfo = {
  id: number;
  author: string;
  timestamp: number;
  segmentCount: number;
  originalLength: number;
  isActive: boolean;
};

export type DecryptedMessage = {
  id: number;
  content: string;
  info: MessageInfo;
};

type MessageBoardInfoType = {
  abi: typeof MessageBoardABI.abi;
  address?: `0x${string}`;
  chainId?: number;
  chainName?: string;
};

/**
 * Helper functions for text encoding/decoding
 */
function encodeTextToSegments(text: string): Uint8Array[] {
  const textBytes = new TextEncoder().encode(text);
  const segments: Uint8Array[] = [];
  
  // Split into 8-byte chunks (euint64 size)
  for (let i = 0; i < textBytes.length; i += 8) {
    const chunk = new Uint8Array(8);
    const end = Math.min(i + 8, textBytes.length);
    
    // Copy bytes to chunk
    for (let j = 0; j < end - i; j++) {
      chunk[j] = textBytes[i + j];
    }
    // Remaining bytes are already 0 (zero padding)
    
    segments.push(chunk);
  }
  
  return segments;
}

function decodeSegmentsToText(segments: bigint[], originalLength: number): string {
  const allBytes = new Uint8Array(originalLength);
  let offset = 0;
  
  for (const segment of segments) {
    // Convert bigint to bytes
    // Note: Encoding uses big-endian (segment[0] is MSB), so we need to extract bytes in reverse
    const segmentBytes = new Uint8Array(8);
    let value = segment;
    
    // Extract bytes from least significant to most significant (little-endian extraction)
    for (let i = 0; i < 8; i++) {
      segmentBytes[7 - i] = Number(value & BigInt(0xFF)); // Store in reverse order
      value >>= BigInt(8);
    }
    
    // Now segmentBytes[0] is the most significant byte (matches original encoding)
    const remaining = originalLength - offset;
    const copyLength = Math.min(8, remaining);
    
    for (let i = 0; i < copyLength; i++) {
      allBytes[offset + i] = segmentBytes[i];
    }
    
    offset += copyLength;
    if (offset >= originalLength) break;
  }
  
  return new TextDecoder().decode(allBytes);
}

/**
 * Resolves MessageBoard contract metadata for the given EVM chainId
 */
function getMessageBoardByChainId(
  chainId: number | undefined
): MessageBoardInfoType {
  if (!chainId) {
    return { abi: MessageBoardABI.abi };
  }

  const entry =
    MessageBoardAddresses[chainId.toString() as keyof typeof MessageBoardAddresses];

  if (!entry || !("address" in entry) || entry.address === ethers.ZeroAddress) {
    return { abi: MessageBoardABI.abi, chainId };
  }

  return {
    address: entry?.address as `0x${string}` | undefined,
    chainId: entry?.chainId ?? chainId,
    chainName: entry?.chainName,
    abi: MessageBoardABI.abi,
  };
}

export const useMessageBoard = (parameters: {
  instance: FhevmInstance | undefined;
  fhevmDecryptionSignatureStorage: GenericStringStorage;
  eip1193Provider: ethers.Eip1193Provider | undefined;
  chainId: number | undefined;
  ethersSigner: ethers.JsonRpcSigner | undefined;
  ethersReadonlyProvider: ethers.ContractRunner | undefined;
  sameChain: RefObject<(chainId: number | undefined) => boolean>;
  sameSigner: RefObject<
    (ethersSigner: ethers.JsonRpcSigner | undefined) => boolean
  >;
}) => {
  const {
    instance,
    fhevmDecryptionSignatureStorage,
    chainId,
    ethersSigner,
    ethersReadonlyProvider,
    sameChain,
    sameSigner,
  } = parameters;

  // States and refs
  const [messageCount, setMessageCount] = useState<number>(0);
  const [recentMessages, setRecentMessages] = useState<MessageInfo[]>([]);
  const [decryptedMessages, setDecryptedMessages] = useState<Map<number, string>>(new Map());
  
  const [isPostingMessage, setIsPostingMessage] = useState<boolean>(false);
  const [isLoadingMessages, setIsLoadingMessages] = useState<boolean>(false);
  const [isDecrypting, setIsDecrypting] = useState<boolean>(false);
  const [message, setMessage] = useState<string>("");
  const [alert, setAlert] = useState<{ title: string; message: string; type: "error" | "warning" | "info" } | null>(null);

  const messageBoardRef = useRef<MessageBoardInfoType | undefined>(undefined);
  const isPostingMessageRef = useRef<boolean>(isPostingMessage);
  const isLoadingMessagesRef = useRef<boolean>(isLoadingMessages);
  const isDecryptingRef = useRef<boolean>(isDecrypting);

  // Contract info
  const messageBoard = useMemo(() => {
    const c = getMessageBoardByChainId(chainId);
    messageBoardRef.current = c;

    if (!c.address) {
      setMessage(`MessageBoard deployment not found for chainId=${chainId}.`);
    }

    return c;
  }, [chainId]);

  // Contract deployment check
  const isDeployed = useMemo(() => {
    if (!messageBoard) {
      return undefined;
    }
    return (Boolean(messageBoard.address) && messageBoard.address !== ethers.ZeroAddress);
  }, [messageBoard]);

  // Capability checks
  const canInteract = useMemo(() => {
    return messageBoard.address && ethersReadonlyProvider && !isLoadingMessages;
  }, [messageBoard.address, ethersReadonlyProvider, isLoadingMessages]);

  const canPost = useMemo(() => {
    return messageBoard.address && instance && ethersSigner && !isPostingMessage;
  }, [messageBoard.address, instance, ethersSigner, isPostingMessage]);

  const canDecrypt = useMemo(() => {
    return messageBoard.address && instance && ethersSigner && !isDecrypting;
  }, [messageBoard.address, instance, ethersSigner, isDecrypting]);

  // Load message count and recent messages
  const refreshMessages = useCallback(() => {
    console.log("[useMessageBoard] call refreshMessages()");
    if (isLoadingMessagesRef.current) {
      return;
    }

    if (
      !messageBoardRef.current ||
      !messageBoardRef.current?.chainId ||
      !messageBoardRef.current?.address ||
      !ethersReadonlyProvider
    ) {
      setMessageCount(0);
      setRecentMessages([]);
      return;
    }

    isLoadingMessagesRef.current = true;
    setIsLoadingMessages(true);

    const thisChainId = messageBoardRef.current.chainId;
    const thisMessageBoardAddress = messageBoardRef.current.address;

    const thisMessageBoardContract = new ethers.Contract(
      thisMessageBoardAddress,
      messageBoardRef.current.abi,
      ethersReadonlyProvider
    );

    Promise.all([
      thisMessageBoardContract.messageCount(),
      thisMessageBoardContract.getRecentMessages(20) // Get last 20 messages
    ])
      .then(([count, messageIds]) => {
        console.log("[useMessageBoard] messageCount=" + count);
        console.log("[useMessageBoard] messageIds array=", messageIds);
        console.log("[useMessageBoard] recent messages=" + messageIds.length);
        
        if (messageIds.length === 0 && Number(count) > 0) {
          console.warn("[useMessageBoard] WARNING: messageCount > 0 but no messageIds returned!");
        }
        
        // Check if we have valid contract address and chainId
        // Note: We don't check messageBoardRef.current here because it might have changed
        // We only check if the values we captured are valid
        const hasValidContract = thisMessageBoardAddress && thisChainId;
        
        console.log("[useMessageBoard] thisChainId:", thisChainId);
        console.log("[useMessageBoard] thisMessageBoardAddress:", thisMessageBoardAddress);
        console.log("[useMessageBoard] hasValidContract:", hasValidContract);
        
        if (hasValidContract) {
          setMessageCount(Number(count));

          // Get message info for each ID
          const messageInfoPromises = messageIds.map((id: bigint) => {
            console.log("[useMessageBoard] Fetching info for message ID:", id);
            return thisMessageBoardContract.getMessageInfo(id).then((info: any) => {
              console.log("[useMessageBoard] Got info for message", id, ":", info);
              return {
                id: Number(id),
                author: info[0],
                timestamp: Number(info[1]),
                segmentCount: Number(info[2]),
                originalLength: Number(info[3]),
                isActive: info[4],
              };
            });
          });

          Promise.all(messageInfoPromises)
            .then((messagesInfo) => {
              console.log("[useMessageBoard] Loaded", messagesInfo.length, "messages:", messagesInfo);
              
              // Filter out inactive messages
              const activeMessages = messagesInfo.filter(msg => msg.isActive);
              console.log("[useMessageBoard] Active messages:", activeMessages);
              
              // At this point, we've already validated the contract address at the start
              // Just set the messages - if contract changed, it's fine, we're using the right data
              console.log("[useMessageBoard] Setting recentMessages to:", activeMessages);
              setRecentMessages(activeMessages);
              
              isLoadingMessagesRef.current = false;
              setIsLoadingMessages(false);
            })
            .catch((e) => {
              console.error("[useMessageBoard] Failed to load message info:", e);
              setMessage("Failed to load message info: " + e.message);
              isLoadingMessagesRef.current = false;
              setIsLoadingMessages(false);
            });
        } else {
          console.log("[useMessageBoard] Conditions not met, not loading messages");
          isLoadingMessagesRef.current = false;
          setIsLoadingMessages(false);
        }
      })
      .catch((e) => {
        console.error("[useMessageBoard] refreshMessages failed:", e);
        setMessage("MessageBoard.refreshMessages() call failed! error=" + e.message);

        isLoadingMessagesRef.current = false;
        setIsLoadingMessages(false);
      });
  }, [ethersReadonlyProvider]);

  // Auto refresh messages - 仅在连接且有合约地址时刷新
  useEffect(() => {
    // 仅当有合约地址和 provider 时才刷新
    if (messageBoard.address && ethersReadonlyProvider) {
      refreshMessages();
    } else {
      // 如果没有合约，清空消息列表
      setMessageCount(0);
      setRecentMessages([]);
    }
  }, [messageBoard.address, ethersReadonlyProvider, refreshMessages]);

  // Post new message
  const postMessage = useCallback(
    async (messageText: string) => {
      if (isPostingMessageRef.current) {
        return;
      }

      if (!messageBoard.address || !instance || !ethersSigner) {
        return;
      }

      if (messageText.length === 0 || messageText.length > 280) {
        setMessage("Message must be between 1 and 280 characters");
        return;
      }

      const thisChainId = chainId;
      const thisMessageBoardAddress = messageBoard.address;
      const thisEthersSigner = ethersSigner;
      const thisMessageBoardContract = new ethers.Contract(
        thisMessageBoardAddress,
        messageBoard.abi,
        thisEthersSigner
      );

      isPostingMessageRef.current = true;
      setIsPostingMessage(true);
      setMessage(`Posting message: "${messageText}"`);

      const run = async () => {
        // Let the browser repaint before running encryption (CPU-costly)
        await new Promise((resolve) => setTimeout(resolve, 100));

        // Capture initial values for checking staleness
        const initialAddress = thisMessageBoardAddress;
        const initialChainId = thisChainId;

        try {
          console.log("[postMessage] Starting encryption...");
          console.log("[postMessage] Address:", initialAddress);
          console.log("[postMessage] ChainId:", initialChainId);
          console.log("[postMessage] Signer address:", thisEthersSigner.address);

          // Encode text to segments
          const segments = encodeTextToSegments(messageText);
          console.log(`[postMessage] Message will be stored in ${segments.length} segments`);

          // Create encrypted inputs for each segment
          const encryptedSegments = [];
          const inputProofs = [];

          for (let i = 0; i < segments.length; i++) {
            const segment = segments[i];
            const segmentBigInt = BigInt(
              "0x" + Array.from(segment).map(b => b.toString(16).padStart(2, '0')).join('')
            );

            console.log(`[postMessage] Encrypting segment ${i + 1}/${segments.length}`);

            const input = instance.createEncryptedInput(
              initialAddress,
              thisEthersSigner.address
            );
            input.add64(segmentBigInt);

            // CPU-intensive encryption
            const encrypted = await input.encrypt();

            console.log(`[postMessage] Segment ${i + 1} encrypted successfully`);

            encryptedSegments.push(encrypted.handles[0]);
            inputProofs.push(encrypted.inputProof);
          }

          console.log("[postMessage] All segments encrypted, submitting to blockchain...");
          setMessage("Submitting message to blockchain...");

          // Call contract
          console.log("[postMessage] Calling contract.postMessage()");
          const tx = await thisMessageBoardContract.postMessage(
            encryptedSegments,
            inputProofs,
            messageText.length
          );

          console.log("[postMessage] Transaction submitted:", tx.hash);
          setMessage(`Waiting for transaction: ${tx.hash}`);

          const receipt = await tx.wait();

          console.log("[postMessage] Transaction confirmed!");
          setMessage(`Message posted successfully! Gas used: ${receipt?.gasUsed}`);

          // Wait a bit for the new message to be indexed, then refresh
          console.log("[postMessage] Waiting before refresh...");
          setTimeout(() => {
            console.log("[postMessage] Refreshing messages...");
            refreshMessages();
          }, 1000);
        } catch (error: any) {
          console.error("[postMessage] Error:", error);
          setMessage(`Failed to post message: ${error.message || error}`);
        } finally {
          isPostingMessageRef.current = false;
          setIsPostingMessage(false);
        }
      };

      run();
    },
    [
      ethersSigner,
      messageBoard.address,
      messageBoard.abi,
      instance,
      chainId,
      refreshMessages,
      sameChain,
      sameSigner,
    ]
  );

  // Decrypt message
  const decryptMessage = useCallback(
    async (messageId: number) => {
      if (isDecryptingRef.current) {
        return;
      }

      if (!messageBoard.address || !instance || !ethersSigner) {
        return;
      }

      // Check if already decrypted
      if (decryptedMessages.has(messageId)) {
        return;
      }

      const thisChainId = chainId;
      const thisMessageBoardAddress = messageBoard.address;
      const thisEthersSigner = ethersSigner;
      const thisMessageBoardContract = new ethers.Contract(
        thisMessageBoardAddress,
        messageBoard.abi,
        thisEthersSigner
      );

      isDecryptingRef.current = true;
      setIsDecrypting(true);
      setMessage(`Decrypting message ${messageId}...`);

      const run = async () => {
        try {
          console.log("[decryptMessage] Starting decryption for message", messageId);
          
          // Get message signature for decryption
          console.log("[decryptMessage] Loading or signing decryption signature...");
          const sig: FhevmDecryptionSignature | null =
            await FhevmDecryptionSignature.loadOrSign(
              instance,
              [messageBoard.address as `0x${string}`],
              ethersSigner,
              fhevmDecryptionSignatureStorage
            );

          if (!sig) {
            console.error("[decryptMessage] Failed to build decryption signature");
            setMessage("Unable to build FHEVM decryption signature");
            return;
          }

          console.log("[decryptMessage] Signature ready, getting encrypted message content...");
          setMessage("Getting encrypted message content...");

          // Get encrypted message
          const [content, segmentCount, originalLength] = 
            await thisMessageBoardContract.getMessage(messageId);

          console.log("[decryptMessage] Got encrypted message:", {
            segmentCount,
            originalLength,
            contentLength: content.length
          });

          setMessage("Decrypting message content...");

          // Prepare handles for decryption
          const handles = content.map((segment: string) => ({
            handle: segment,
            contractAddress: thisMessageBoardAddress
          }));

          console.log("[decryptMessage] Decrypting", handles.length, "segments...");

          // Decrypt all segments
          const decryptedResults = await instance.userDecrypt(
            handles,
            sig.privateKey,
            sig.publicKey,
            sig.signature,
            sig.contractAddresses,
            sig.userAddress,
            sig.startTimestamp,
            sig.durationDays
          );

          console.log("[decryptMessage] Decryption results:", decryptedResults);

          // Convert handles to values
          const segmentValues = content.map((handle: string) => {
            const value = decryptedResults[handle];
            console.log("[decryptMessage] Handle", handle, "->", value);
            return BigInt(value);
          });

          // Decode segments to text
          // Convert BigInt values to number for decodeSegmentsToText
          const originalLengthNum = Number(originalLength);
          console.log("[decryptMessage] originalLength (converted):", originalLengthNum);
          const decryptedText = decodeSegmentsToText(segmentValues, originalLengthNum);
          console.log("[decryptMessage] Decrypted text:", decryptedText);

          // Store decrypted message
          setDecryptedMessages(prev => {
            const newMap = new Map(prev);
            newMap.set(messageId, decryptedText);
            console.log("[decryptMessage] Updated decryptedMessages, size:", newMap.size);
            return newMap;
          });

          setMessage(`Message ${messageId} decrypted: "${decryptedText}"`);
          console.log("[decryptMessage] Decryption complete!");
        } catch (error: any) {
          console.error("[decryptMessage] Error:", error);
          
          // Check for UnauthorizedAccess error
          const errorMessage = error.message || String(error);
          if (errorMessage.includes("UnauthorizedAccess") || errorMessage.includes("execution reverted: UnauthorizedAccess")) {
            setAlert({
              title: "Access Denied",
              message: "You don't have permission to decrypt this message. Please contact the message author to grant you access.",
              type: "warning"
            });
            setMessage("Access denied to this message");
          } else {
            setMessage(`Failed to decrypt message: ${errorMessage}`);
          }
        } finally {
          isDecryptingRef.current = false;
          setIsDecrypting(false);
        }
      };

      run();
    },
    [
      fhevmDecryptionSignatureStorage,
      ethersSigner,
      messageBoard.address,
      messageBoard.abi,
      instance,
      chainId,
      decryptedMessages,
      sameChain,
      sameSigner,
    ]
  );

  // Check access for multiple messages
  const checkMessagesAccess = useCallback(
    async (messageIds: number[], userAddress: string): Promise<Map<number, boolean>> => {
      if (!messageBoard.address || !ethersReadonlyProvider || !userAddress) {
        return new Map();
      }

      const thisMessageBoardContract = new ethers.Contract(
        messageBoard.address,
        messageBoard.abi,
        ethersReadonlyProvider
      );

      try {
        // Check access for all messages in parallel
        const accessChecks = await Promise.all(
          messageIds.map(id => 
            thisMessageBoardContract.checkAccess(id, userAddress)
              .then((hasAccess: boolean) => ({ id, hasAccess }))
              .catch(() => ({ id, hasAccess: false }))
          )
        );

        const accessMap = new Map<number, boolean>();
        accessChecks.forEach(({ id, hasAccess }) => {
          accessMap.set(id, hasAccess);
        });

        return accessMap;
      } catch (error) {
        console.error("[checkMessagesAccess] Error:", error);
        return new Map();
      }
    },
    [messageBoard.address, messageBoard.abi, ethersReadonlyProvider]
  );

  // Grant access to message
  const grantAccess = useCallback(
    async (messageId: number, userAddress: string) => {
      if (!messageBoard.address || !ethersSigner) {
        return;
      }

      if (!ethers.isAddress(userAddress)) {
        setMessage("Invalid user address");
        return;
      }

      const thisMessageBoardContract = new ethers.Contract(
        messageBoard.address,
        messageBoard.abi,
        ethersSigner
      );

      try {
        setMessage(`Granting access to message ${messageId} for ${userAddress}...`);

        const tx = await thisMessageBoardContract.grantAccess(messageId, userAddress);
        setMessage(`Waiting for transaction confirmation: ${tx.hash}...`);
        
        const receipt = await tx.wait();

        setMessage(`✅ Access granted successfully! The user can now decrypt this message.`);
        
        // Show success alert
        setAlert({
          title: "Access Granted",
          message: `Successfully granted access to ${userAddress.slice(0, 6)}...${userAddress.slice(-4)}. They can now decrypt and view this message.`,
          type: "info"
        });
      } catch (error: any) {
        const errorMessage = error.message || String(error);
        setMessage(`Failed to grant access: ${errorMessage}`);
        
        // Show error alert
        setAlert({
          title: "Grant Access Failed",
          message: errorMessage.includes("NotMessageAuthor")
            ? "Only the message author can grant access to this message."
            : `Failed to grant access: ${errorMessage}`,
          type: "error"
        });
      }
    },
    [messageBoard.address, messageBoard.abi, ethersSigner]
  );

  return {
    contractAddress: messageBoard.address,
    isDeployed,
    canInteract,
    canPost,
    canDecrypt,
    messageCount,
    recentMessages,
    decryptedMessages,
    isPostingMessage,
    isLoadingMessages,
    isDecrypting,
    message,
    alert,
    clearAlert: () => setAlert(null),
    postMessage,
    decryptMessage,
    grantAccess,
    checkMessagesAccess,
    refreshMessages,
  };
};
