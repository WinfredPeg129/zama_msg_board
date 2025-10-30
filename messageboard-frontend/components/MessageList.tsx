"use client";

import { useState, useMemo, useEffect } from "react";
import { MessageInfo, DecryptedMessage } from "@/hooks/useMessageBoard";
import { WalletState } from "@/hooks/wallet/WalletTypes";
import { MessageFilter } from "./MessageBoardApp";

interface MessageListProps {
  messageBoard: {
    recentMessages: MessageInfo[];
    decryptedMessages: Map<number, string>;
    canDecrypt?: boolean;
    isDecrypting?: boolean;
    isLoadingMessages?: boolean;
    decryptMessage: (messageId: number) => Promise<void>;
    grantAccess: (messageId: number, userAddress: string) => Promise<void>;
    refreshMessages: () => void;
    checkMessagesAccess?: (messageIds: number[], userAddress: string) => Promise<Map<number, boolean>>;
  };
  wallet: WalletState;
  filter: MessageFilter;
}

export function MessageList({ messageBoard, wallet, filter }: MessageListProps) {
  const [selectedMessage, setSelectedMessage] = useState<number | null>(null);
  const [grantAccessTo, setGrantAccessTo] = useState<string>("");
  const [showGrantAccess, setShowGrantAccess] = useState<number | null>(null);
  const [messagesAccess, setMessagesAccess] = useState<Map<number, boolean>>(new Map());

  const formatTimestamp = (timestamp: number) => {
    const date = new Date(timestamp * 1000);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (days > 0) return `${days}d ago`;
    if (hours > 0) return `${hours}h ago`;
    if (minutes > 0) return `${minutes}m ago`;
    return "Just now";
  };

  const formatAddress = (address: string) => {
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  };

  const isMyMessage = (author: string) => {
    return wallet.address?.toLowerCase() === author.toLowerCase();
  };

  // Check access for messages when they change or filter is "accessible"
  useEffect(() => {
    if (
      filter === "accessible" && 
      wallet.address && 
      messageBoard.recentMessages.length > 0 &&
      messageBoard.checkMessagesAccess
    ) {
      console.log("[MessageList] Checking access for", messageBoard.recentMessages.length, "messages");
      const messageIds = messageBoard.recentMessages.map(msg => msg.id);
      messageBoard.checkMessagesAccess(messageIds, wallet.address)
        .then(accessMap => {
          console.log("[MessageList] Access check results:", accessMap);
          setMessagesAccess(accessMap);
        })
        .catch(error => {
          console.error("[MessageList] Failed to check access:", error);
        });
    } else if (filter !== "accessible") {
      // Clear access map when not using accessible filter
      setMessagesAccess(new Map());
    }
  }, [filter, wallet.address, messageBoard.recentMessages, messageBoard.checkMessagesAccess]);

  // Filter messages based on selected filter
  const filteredMessages = useMemo(() => {
    const result = (() => {
      console.log("[MessageList] recentMessages:", messageBoard.recentMessages);
      console.log("[MessageList] filter:", filter);
      console.log("[MessageList] wallet.address:", wallet.address);
      
      if (!wallet.address) return messageBoard.recentMessages;

      switch (filter) {
        case "my":
          return messageBoard.recentMessages.filter(msg => 
            wallet.address?.toLowerCase() === msg.author.toLowerCase()
          );
      case "accessible":
        // Accessible messages are those where:
        // 1. User is the author (they always have access)
        // 2. User has been granted access (checked via contract)
        return messageBoard.recentMessages.filter(msg => {
          if (isMyMessage(msg.author)) {
            return true; // User owns this message
          }
          // Check if user has access permission
          const hasAccess = messagesAccess.get(msg.id);
          return hasAccess === true;
        });
        case "all":
        default:
          return messageBoard.recentMessages;
      }
    })();
    
    console.log("[MessageList] filteredMessages result:", result);
    console.log("[MessageList] messagesAccess:", messagesAccess);
    return result;
  }, [messageBoard.recentMessages, messageBoard.decryptedMessages, filter, wallet.address, messagesAccess, isMyMessage]);

  const handleDecrypt = async (messageId: number) => {
    if (messageBoard.canDecrypt && !messageBoard.isDecrypting) {
      await messageBoard.decryptMessage(messageId);
    }
  };

  const handleGrantAccess = async (messageId: number) => {
    if (grantAccessTo.trim()) {
      try {
        await messageBoard.grantAccess(messageId, grantAccessTo.trim());
        setGrantAccessTo("");
        setShowGrantAccess(null);
        // Refresh messages to update access status
        setTimeout(() => {
          messageBoard.refreshMessages();
          // Re-check access if on accessible filter
          if (filter === "accessible" && wallet.address && messageBoard.checkMessagesAccess) {
            const messageIds = messageBoard.recentMessages.map(msg => msg.id);
            messageBoard.checkMessagesAccess(messageIds, wallet.address)
              .then(accessMap => {
                setMessagesAccess(accessMap);
              });
          }
        }, 1000);
      } catch (error) {
        console.error("Failed to grant access:", error);
      }
    }
  };

  if (messageBoard.isLoadingMessages) {
    return (
      <div className="glass p-6 rounded-xl h-full flex items-center justify-center">
        <div className="text-center">
          <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-text-secondary">Loading messages...</p>
        </div>
      </div>
    );
  }

  // Use filteredMessages.length instead of recentMessages.length
  if (filteredMessages.length === 0 && !messageBoard.isLoadingMessages) {
    return (
      <div className="glass p-8 rounded-xl h-full flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-primary/10 flex items-center justify-center">
            <svg className="w-8 h-8 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} 
                    d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
            </svg>
          </div>
          <h3 className="text-lg font-semibold text-text-primary mb-2">No Messages Yet</h3>
          <p className="text-text-secondary mb-4">
            {messageBoard.recentMessages.length === 0 
              ? "Be the first to post an encrypted message!"
              : "No messages match the current filter."}
          </p>
          <button
            onClick={messageBoard.refreshMessages}
            className="px-4 py-2 text-sm bg-primary/10 hover:bg-primary/20 text-primary 
                     rounded-lg transition-colors duration-200"
          >
            Refresh
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="glass p-6 rounded-xl h-full flex flex-col">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-text-primary">
          {filter === "all" && "All Messages"}
          {filter === "my" && "My Messages"}
          {filter === "accessible" && "Accessible Messages"}
          {" "}({filteredMessages.length})
        </h3>
        <button
          onClick={messageBoard.refreshMessages}
          className="px-3 py-1.5 text-sm bg-primary/10 hover:bg-primary/20 text-primary 
                   rounded-lg transition-colors duration-200 flex items-center space-x-1"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} 
                  d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
          <span>Refresh</span>
        </button>
      </div>

      <div className="flex-1 overflow-y-auto space-y-4">
        {filteredMessages.length === 0 ? (
          <div className="text-center py-8 text-text-secondary">
            <p>No messages match the current filter.</p>
          </div>
        ) : (
          filteredMessages.map((message) => {
          const isDecrypted = messageBoard.decryptedMessages.has(message.id);
          const decryptedContent = messageBoard.decryptedMessages.get(message.id);
          const isOwner = isMyMessage(message.author);

          console.log("[MessageList] Message", message.id, {
            isDecrypted,
            decryptedContent,
            decryptedMessagesSize: messageBoard.decryptedMessages.size,
            decryptedMessagesKeys: Array.from(messageBoard.decryptedMessages.keys())
          });

          return (
            <div
              key={message.id}
              className={`glass-effect p-4 rounded-lg border transition-all duration-200 hover:shadow-lg
                         ${selectedMessage === message.id ? 'ring-2 ring-primary/50' : ''}`}
              onClick={() => setSelectedMessage(selectedMessage === message.id ? null : message.id)}
            >
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center space-x-3">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white font-medium
                                   ${isOwner ? 'bg-primary' : 'bg-gray-400'}`}>
                    {isOwner ? '👤' : '👥'}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-text-primary">
                      {isOwner ? 'You' : formatAddress(message.author)}
                    </p>
                    <p className="text-xs text-text-secondary">
                      {formatTimestamp(message.timestamp)}
                    </p>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  {isOwner && (
                    <span className="px-2 py-1 text-xs bg-primary/10 text-primary rounded-full">
                      Owner
                    </span>
                  )}
                  <span className="text-xs text-text-secondary">
                    ID: {message.id}
                  </span>
                </div>
              </div>

              <div className="mb-3">
                {isDecrypted && decryptedContent ? (
                  <div className="bg-green-50 border border-green-200 p-3 rounded-lg">
                    <div className="flex items-start space-x-2">
                      <svg className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" />
                      </svg>
                      <div className="flex-1">
                        <p className="text-sm font-medium text-green-800 mb-1">Decrypted Message:</p>
                        <p className="text-green-700 whitespace-pre-wrap break-words">{decryptedContent}</p>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="bg-gray-50 border border-gray-200 p-3 rounded-lg">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <svg className="w-4 h-4 text-gray-500" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" />
                        </svg>
                        <span className="text-sm text-gray-600">🔒 Encrypted Message</span>
                      </div>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDecrypt(message.id);
                        }}
                        disabled={!messageBoard.canDecrypt || !!messageBoard.isDecrypting}
                        className="px-3 py-1 text-xs bg-primary hover:bg-primary/90 text-white rounded
                                 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                      >
                        {messageBoard.isDecrypting ? 'Decrypting...' : 'Decrypt'}
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between text-xs text-text-secondary">
                <div className="flex items-center space-x-4">
                  <span>{message.segmentCount} segments</span>
                  <span>{message.originalLength} bytes</span>
                </div>
                
                {isOwner && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setShowGrantAccess(showGrantAccess === message.id ? null : message.id);
                    }}
                    className="px-3 py-1.5 text-xs bg-primary/10 hover:bg-primary/20 text-primary rounded-lg
                             transition-colors font-medium flex items-center space-x-1"
                  >
                    <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M8 9a3 3 0 100-6 3 3 0 000 6zM8 11a6 6 0 016 6H2a6 6 0 016-6zM16 7a1 1 0 10-2 0v1h-1a1 1 0 100 2h1v1a1 1 0 102 0v-1h1a1 1 0 100-2h-1V7z" />
                    </svg>
                    <span>Grant Access</span>
                  </button>
                )}
              </div>

              {/* Grant Access Form */}
              {showGrantAccess === message.id && (
                <div className="mt-3 pt-3 border-t border-border">
                  <div className="mb-2">
                    <label className="block text-xs font-medium text-text-secondary mb-1">
                      Grant Access to Message
                    </label>
                    <p className="text-xs text-text-secondary/80 mb-2">
                      Enter the wallet address of the user you want to grant access to view this encrypted message.
                    </p>
                  </div>
                  <div className="flex flex-col space-y-2">
                    <input
                      type="text"
                      value={grantAccessTo}
                      onChange={(e) => setGrantAccessTo(e.target.value)}
                      placeholder="0x..."
                      className="flex-1 px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 
                               focus:ring-primary/50 focus:border-primary bg-white dark:bg-gray-800
                               text-gray-900 dark:text-gray-100"
                      onClick={(e) => e.stopPropagation()}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && grantAccessTo.trim()) {
                          e.stopPropagation();
                          handleGrantAccess(message.id);
                        }
                      }}
                    />
                    <div className="flex items-center space-x-2">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleGrantAccess(message.id);
                        }}
                        disabled={!grantAccessTo.trim()}
                        className="flex-1 px-4 py-2 text-sm bg-primary hover:bg-primary/90 text-white rounded-lg
                                 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium"
                      >
                        Grant Access
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setShowGrantAccess(null);
                          setGrantAccessTo("");
                        }}
                        className="px-4 py-2 text-sm bg-gray-200 hover:bg-gray-300 text-gray-700 rounded-lg
                                 transition-colors dark:bg-gray-700 dark:hover:bg-gray-600 dark:text-gray-200"
                      >
                        Cancel
                      </button>
                    </div>
                    <p className="text-xs text-text-secondary/70">
                      💡 The user will be able to decrypt and read this message after you grant access.
                    </p>
                  </div>
                </div>
              )}
            </div>
          );
          })
        )}
      </div>
    </div>
  );
}
