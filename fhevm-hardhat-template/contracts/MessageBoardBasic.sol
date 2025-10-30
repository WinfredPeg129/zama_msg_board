// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {FHE, euint64, externalEuint64, euint32} from "@fhevm/solidity/lib/FHE.sol";
import {SepoliaConfig} from "@fhevm/solidity/config/ZamaConfig.sol";

/// @title Basic Message Board - minimal viable version
contract MessageBoardBasic is SepoliaConfig {

    /// @notice Structure representing an encrypted message
    struct Message {
        address author;
        uint256 timestamp;
        euint64 content;
        bool isActive;
    }

    /// @notice Mapping from message ID to message data
    mapping(uint256 => Message) public messages;

    /// @notice Total number of messages posted
    uint256 public messageCount;

    /// @notice Mapping to track if a message ID exists
    mapping(uint256 => bool) public messageExists;

    event MessagePosted(uint256 indexed messageId, address indexed author, uint256 timestamp);

    /// @notice Post a new encrypted message
    function postMessage(externalEuint64 encryptedContent, bytes calldata inputProof) external {
        uint256 messageId = messageCount++;

        Message storage newMessage = messages[messageId];
        newMessage.author = msg.sender;
        newMessage.timestamp = block.timestamp;
        newMessage.content = FHE.fromExternal(encryptedContent, inputProof);
        newMessage.isActive = true;

        messageExists[messageId] = true;

        // Grant access permissions
        FHE.allowThis(newMessage.content);
        FHE.allow(newMessage.content, msg.sender);

        emit MessagePosted(messageId, msg.sender, block.timestamp);
    }

    /// @notice Get encrypted message content
    function getMessage(uint256 messageId) external view returns (euint64 content, address author, uint256 timestamp) {
        require(messageExists[messageId], "Message not found");
        require(FHE.isSenderAllowed(messages[messageId].content), "Not authorized");

        Message storage message = messages[messageId];
        require(message.isActive, "Message not active");

        return (message.content, message.author, message.timestamp);
    }
}

