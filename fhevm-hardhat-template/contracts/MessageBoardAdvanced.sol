// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {FHE, euint64, externalEuint64} from "@fhevm/solidity/lib/FHE.sol";
import {SepoliaConfig} from "@fhevm/solidity/config/ZamaConfig.sol";

/// @title Advanced Message Board - with segmented content
contract MessageBoardAdvanced is SepoliaConfig {

    /// @notice Maximum number of segments per message (8 * 8 = 64 bytes max)
    uint8 public constant MAX_SEGMENTS = 8;

    /// @notice Structure representing an encrypted message
    struct Message {
        address author;
        uint256 timestamp;
        euint64[] content;       // Encrypted content segments
        uint8 segmentCount;      // Actual number of segments used
        uint16 originalLength;   // Original text length in bytes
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

    event MessagePosted(uint256 indexed messageId, address indexed author, uint256 timestamp, uint8 segmentCount);

    /// @notice Post a new encrypted message
    function postMessage(
        externalEuint64[] calldata encryptedSegments,
        bytes[] calldata inputProofs,
        uint16 originalLength
    ) external {
        require(encryptedSegments.length > 0, "Empty message");
        require(encryptedSegments.length <= MAX_SEGMENTS, "Too many segments");
        require(encryptedSegments.length == inputProofs.length, "Proof count mismatch");

        uint256 messageId = messageCount++;
        Message storage newMessage = messages[messageId];

        newMessage.author = msg.sender;
        newMessage.timestamp = block.timestamp;
        newMessage.segmentCount = uint8(encryptedSegments.length);
        newMessage.originalLength = originalLength;
        newMessage.isActive = true;

        // Convert external encrypted inputs to internal euint64 and store
        for (uint256 i = 0; i < encryptedSegments.length; i++) {
            euint64 segment = FHE.fromExternal(encryptedSegments[i], inputProofs[i]);
            newMessage.content.push(segment);

            // Grant access permissions
            FHE.allowThis(segment);
            FHE.allow(segment, msg.sender);
        }

        messageExists[messageId] = true;
        accessGrants[messageId][msg.sender] = true;

        emit MessagePosted(messageId, msg.sender, block.timestamp, uint8(encryptedSegments.length));
    }

    /// @notice Get encrypted message content
    function getMessage(uint256 messageId)
        external
        view
        returns (
            euint64[] memory content,
            uint8 segmentCount,
            uint16 originalLength,
            address author,
            uint256 timestamp
        )
    {
        require(messageExists[messageId], "Message not found");
        require(accessGrants[messageId][msg.sender], "Not authorized");

        Message storage message = messages[messageId];
        require(message.isActive, "Message not active");

        return (
            message.content,
            message.segmentCount,
            message.originalLength,
            message.author,
            message.timestamp
        );
    }

    /// @notice Get public message info
    function getMessageInfo(uint256 messageId)
        external
        view
        returns (
            address author,
            uint256 timestamp,
            uint8 segmentCount,
            uint16 originalLength,
            bool isActive
        )
    {
        require(messageExists[messageId], "Message not found");

        Message storage message = messages[messageId];
        return (
            message.author,
            message.timestamp,
            message.segmentCount,
            message.originalLength,
            message.isActive
        );
    }
}

