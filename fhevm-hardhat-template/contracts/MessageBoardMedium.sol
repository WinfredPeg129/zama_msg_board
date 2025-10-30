// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {FHE, euint64, externalEuint64, euint32} from "@fhevm/solidity/lib/FHE.sol";
import {SepoliaConfig} from "@fhevm/solidity/config/ZamaConfig.sol";

/// @title Medium Message Board - with access control
contract MessageBoardMedium is SepoliaConfig {

    /// @notice Structure representing an encrypted message
    struct Message {
        address author;
        uint256 timestamp;
        euint64 content;
        bool isActive;
    }

    /// @notice Mapping from message ID to message data
    mapping(uint256 => Message) public messages;

    /// @notice Mapping for access control: messageId => user => hasAccess
    mapping(uint256 => mapping(address => bool)) public accessGrants;

    /// @notice Total number of messages posted
    uint256 public messageCount;

    /// @notice Mapping to track if a message ID exists
    mapping(uint256 => bool) public messageExists;

    event MessagePosted(uint256 indexed messageId, address indexed author, uint256 timestamp);
    event AccessGranted(uint256 indexed messageId, address indexed grantee, address indexed granter);

    /// @notice Post a new encrypted message
    function postMessage(externalEuint64 encryptedContent, bytes calldata inputProof) external {
        uint256 messageId = messageCount++;

        Message storage newMessage = messages[messageId];
        newMessage.author = msg.sender;
        newMessage.timestamp = block.timestamp;
        newMessage.content = FHE.fromExternal(encryptedContent, inputProof);
        newMessage.isActive = true;

        messageExists[messageId] = true;
        accessGrants[messageId][msg.sender] = true; // Author has access

        // Grant access permissions
        FHE.allowThis(newMessage.content);
        FHE.allow(newMessage.content, msg.sender);

        emit MessagePosted(messageId, msg.sender, block.timestamp);
    }

    /// @notice Get encrypted message content
    function getMessage(uint256 messageId) external view returns (euint64 content, address author, uint256 timestamp) {
        require(messageExists[messageId], "Message not found");
        require(accessGrants[messageId][msg.sender], "Not authorized");

        Message storage message = messages[messageId];
        require(message.isActive, "Message not active");

        return (message.content, message.author, message.timestamp);
    }

    /// @notice Grant access to a message for a specific user
    function grantAccess(uint256 messageId, address user) external {
        require(messageExists[messageId], "Message not found");

        Message storage message = messages[messageId];
        require(message.author == msg.sender, "Not message author");
        require(message.isActive, "Message not active");

        // Grant access to encrypted content
        FHE.allow(messages[messageId].content, user);
        accessGrants[messageId][user] = true;

        emit AccessGranted(messageId, user, msg.sender);
    }

    /// @notice Check if a user has access to a message
    function checkAccess(uint256 messageId, address user) external view returns (bool hasAccess) {
        if (!messageExists[messageId]) return false;
        return accessGrants[messageId][user];
    }
}

