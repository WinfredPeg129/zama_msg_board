"use client";

import { useState } from "react";

interface MessageFormProps {
  messageBoard: {
    canPost?: boolean;
    isPostingMessage?: boolean;
    postMessage: (message: string) => Promise<void>;
    message?: string;
  };
}

export function MessageForm({ messageBoard }: MessageFormProps) {
  const [message, setMessage] = useState("");
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);

  const maxLength = 280;
  const remainingChars = maxLength - message.length;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!message.trim() || message.length > maxLength || !messageBoard.canPost) {
      return;
    }

    try {
      await messageBoard.postMessage(message.trim());
      setMessage(""); // Clear form on success
    } catch (error) {
      console.error("Failed to post message:", error);
    }
  };

  const addEmoji = (emoji: string) => {
    if (message.length + emoji.length <= maxLength) {
      setMessage(prev => prev + emoji);
    }
    setShowEmojiPicker(false);
  };

  const commonEmojis = ["😀", "😂", "❤️", "👍", "👎", "😢", "😡", "🎉", "🔥", "💯", "🤔", "😎"];

  return (
    <div className="glass p-6 rounded-xl">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-lg font-semibold text-text-primary">
            Post New Message
          </h2>
          <div className="text-sm text-text-secondary">
            {remainingChars} characters remaining
          </div>
        </div>

        <div className="relative">
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="What's on your mind? This message will be encrypted and stored on the blockchain..."
            className="glass-input w-full min-h-[120px] p-4 rounded-lg resize-none text-text-primary 
                     placeholder-text-secondary/70 focus:ring-2 focus:ring-primary/50"
            maxLength={maxLength}
            disabled={!messageBoard.canPost || !!messageBoard.isPostingMessage}
          />
          
          {/* Character count indicator */}
          <div className={`absolute bottom-3 right-3 text-xs ${
            remainingChars < 20 ? 'text-red-500' : 'text-text-secondary'
          }`}>
            {message.length}/{maxLength}
          </div>
        </div>

        <div className="flex items-center justify-between">
          {/* Emoji Picker */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowEmojiPicker(!showEmojiPicker)}
              className="glass-button p-2 rounded-lg hover:bg-primary/10 transition-colors"
              disabled={!messageBoard.canPost}
            >
              <svg className="w-5 h-5 text-text-secondary" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM7 9a1 1 0 100-2 1 1 0 000 2zm7-1a1 1 0 11-2 0 1 1 0 012 0zm-.464 5.535a1 1 0 10-1.415-1.414 3 3 0 01-4.242 0 1 1 0 00-1.415 1.414 5 5 0 007.072 0z" clipRule="evenodd" />
              </svg>
            </button>

            {showEmojiPicker && (
              <div className="absolute top-full mt-2 left-0 glass p-3 rounded-lg shadow-lg z-10 
                            grid grid-cols-6 gap-2 animate-fadeIn min-w-[200px] max-w-[240px]">
                {commonEmojis.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => addEmoji(emoji)}
                    className="p-2 hover:bg-primary/10 rounded transition-colors text-lg w-full aspect-square 
                             flex items-center justify-center"
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Submit Button */}
          <div className="flex items-center space-x-3">
            <button
              type="button"
              onClick={() => setMessage("")}
              disabled={!message.trim() || messageBoard.isPostingMessage}
              className="px-4 py-2 text-sm text-text-secondary hover:text-text-primary 
                       disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              Clear
            </button>
            
            <button
              type="submit"
              disabled={!message.trim() || message.length > maxLength || 
                       !messageBoard.canPost || !!messageBoard.isPostingMessage}
              className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white 
                       rounded-lg font-medium disabled:opacity-50 disabled:cursor-not-allowed 
                       transition-all duration-200 focus:ring-2 focus:ring-primary/50 
                       flex items-center space-x-2 shadow-md"
            >
              {messageBoard.isPostingMessage ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  <span>Posting...</span>
                </>
              ) : (
                <>
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} 
                          d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                  </svg>
                  <span>Post Message</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Error Message */}
        {messageBoard.message && messageBoard.message.toLowerCase().includes("failed") && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-3">
            <div className="flex items-start space-x-2">
              <svg className="w-5 h-5 text-red-500 mt-0.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
              </svg>
              <div className="flex-1">
                <p className="text-sm font-medium text-red-800">Error</p>
                <p className="text-sm text-red-700 mt-1">{messageBoard.message}</p>
              </div>
            </div>
          </div>
        )}

        {/* Success Message */}
        {messageBoard.message && messageBoard.message.toLowerCase().includes("successfully") && (
          <div className="bg-green-50 border border-green-200 rounded-lg p-3">
            <div className="flex items-start space-x-2">
              <svg className="w-5 h-5 text-green-500 mt-0.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
              <div className="flex-1">
                <p className="text-sm font-medium text-green-800">Success</p>
                <p className="text-sm text-green-700 mt-1">{messageBoard.message}</p>
              </div>
            </div>
          </div>
        )}

        {/* Help Text */}
        <div className="text-xs text-text-secondary/80">
          <div className="flex items-start space-x-2">
            <svg className="w-4 h-4 mt-0.5 text-accent" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
            </svg>
            <div>
              <p>Your message will be encrypted using FHEVM and stored on the blockchain.</p>
              <p className="mt-1">Only you can decrypt and read it initially. You can grant access to others later.</p>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
