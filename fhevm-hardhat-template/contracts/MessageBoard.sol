// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {FHE, euint64, externalEuint64, ebool} from "@fhevm/solidity/lib/FHE.sol";
import {SepoliaConfig} from "@fhevm/solidity/config/ZamaConfig.sol";

/// @title Encrypted Message Board using FHEVM
/// @author FHEVM MessageBoard dApp
/// @notice A decentralized message board where messages are stored encrypted on-chain
/// @dev Text is converted to bytes, then split into euint64 segments for FHEVM storage
contract MessageBoard is SepoliaConfig {
    
    /// @notice Maximum number of euint64 segments per message (35 * 8 = 280 chars max)
    uint8 public constant MAX_SEGMENTS = 35;
    
    /// @notice Structure representing an encrypted message
    struct Message {
        address author;           // Message author
        uint256 timestamp;       // Publication timestamp  
        euint64[] content;       // Encrypted content segments
        uint8 segmentCount;      // Actual number of segments used
        uint16 originalLength;   // Original text length in bytes
        bool isActive;           // Message status
    }
    
    /// @notice Mapping from message ID to message data
    mapping(uint256 => Message) public messages;
    
    /// @notice Mapping for access control: messageId => user => hasAccess
    mapping(uint256 => mapping(address => bool)) public accessGrants;
    
    /// @notice Total number of messages posted
    uint256 public messageCount;
    
    /// @notice Mapping to track if a message ID exists
    mapping(uint256 => bool) public messageExists;
    
    // Events
    event MessagePosted(
        uint256 indexed messageId, 
        address indexed author, 
        uint256 timestamp,
        uint8 segmentCount
    );
    
    event AccessGranted(
        uint256 indexed messageId, 
        address indexed grantee, 
        address indexed granter
    );
    
    event AccessRevoked(
        uint256 indexed messageId, 
        address indexed user, 
        address indexed revoker
    );
    
    // Custom errors
    error MessageNotFound();
    error UnauthorizedAccess(); 
    error InvalidSegmentCount();
    error InvalidTextLength();
    error EmptyMessage();
    error NotMessageAuthor();
    error InvalidProofLength();
    
    /// @notice Post a new encrypted message
    /// @param encryptedSegments Array of encrypted content segments
    /// @param inputProofs Array of input proofs for each segment
    /// @param originalLength Original text length in bytes
    /// @dev Each text segment is encrypted as euint64, supporting up to 280 characters
    function postMessage(
        externalEuint64[] calldata encryptedSegments,
        bytes[] calldata inputProofs,
        uint16 originalLength
    ) external {
        if (encryptedSegments.length == 0) revert EmptyMessage();
        if (encryptedSegments.length > MAX_SEGMENTS) revert InvalidSegmentCount();
        if (encryptedSegments.length != inputProofs.length) revert InvalidProofLength();
        if (originalLength == 0) revert InvalidTextLength();
        
        uint256 messageId = messageCount++;
        Message storage newMessage = messages[messageId];
        
        // Set basic message info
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
        
        // Mark message as existing and grant author access
        messageExists[messageId] = true;
        accessGrants[messageId][msg.sender] = true;
        
        emit MessagePosted(messageId, msg.sender, block.timestamp, uint8(encryptedSegments.length));
    }
    
    /// @notice Get encrypted message content (requires access permission)
    /// @param messageId The ID of the message to retrieve
    /// @return content Array of encrypted segments
    /// @return segmentCount Number of content segments
    /// @return originalLength Original text length
    /// @return author Message author
    /// @return timestamp Publication timestamp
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
        if (!messageExists[messageId]) revert MessageNotFound();
        if (!accessGrants[messageId][msg.sender]) revert UnauthorizedAccess();
        
        Message storage message = messages[messageId];
        if (!message.isActive) revert MessageNotFound();
        
        return (
            message.content,
            message.segmentCount, 
            message.originalLength,
            message.author,
            message.timestamp
        );
    }
    
    /// @notice Get public message info (no encrypted content)
    /// @param messageId The ID of the message
    /// @return author Message author
    /// @return timestamp Publication timestamp  
    /// @return segmentCount Number of content segments
    /// @return originalLength Original text length
    /// @return isActive Whether message is active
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
        if (!messageExists[messageId]) revert MessageNotFound();
        
        Message storage message = messages[messageId];
        return (
            message.author,
            message.timestamp,
            message.segmentCount,
            message.originalLength,
            message.isActive
        );
    }
    
    /// @notice Grant access to a message for a specific user
    /// @param messageId The ID of the message
    /// @param user The address to grant access to
    /// @dev Only message author can grant access
    function grantAccess(uint256 messageId, address user) external {
        if (!messageExists[messageId]) revert MessageNotFound();
        
        Message storage message = messages[messageId];
        if (message.author != msg.sender) revert NotMessageAuthor();
        if (!message.isActive) revert MessageNotFound();
        
        // Grant access to user for all content segments
        for (uint256 i = 0; i < message.content.length; i++) {
            FHE.allow(message.content[i], user);
        }
        
        accessGrants[messageId][user] = true;
        
        emit AccessGranted(messageId, user, msg.sender);
    }
    
    /// @notice Grant access to multiple users for a message
    /// @param messageId The ID of the message  
    /// @param users Array of addresses to grant access to
    function batchGrantAccess(uint256 messageId, address[] calldata users) external {
        if (!messageExists[messageId]) revert MessageNotFound();
        
        Message storage message = messages[messageId];
        if (message.author != msg.sender) revert NotMessageAuthor();
        if (!message.isActive) revert MessageNotFound();
        
        for (uint256 j = 0; j < users.length; j++) {
            address user = users[j];
            
            // Grant access to user for all content segments
            for (uint256 i = 0; i < message.content.length; i++) {
                FHE.allow(message.content[i], user);
            }
            
            accessGrants[messageId][user] = true;
            emit AccessGranted(messageId, user, msg.sender);
        }
    }
    
    /// @notice Check if a user has access to a message
    /// @param messageId The ID of the message
    /// @param user The address to check
    /// @return hasAccess Whether the user has access
    function checkAccess(uint256 messageId, address user) 
        external 
        view 
        returns (bool hasAccess) 
    {
        if (!messageExists[messageId]) return false;
        return accessGrants[messageId][user];
    }
    
    /// @notice Revoke message access (deactivate message, only author can do this)
    /// @param messageId The ID of the message to deactivate
    /// @dev This effectively "deletes" the message by making it inactive
    function deactivateMessage(uint256 messageId) external {
        if (!messageExists[messageId]) revert MessageNotFound();
        
        Message storage message = messages[messageId];
        if (message.author != msg.sender) revert NotMessageAuthor();
        
        message.isActive = false;
        
        emit AccessRevoked(messageId, msg.sender, msg.sender);
    }
    
    /// @notice Get all message IDs by a specific author
    /// @param author The author address
    /// @return messageIds Array of message IDs
    /// @dev This function may be gas-expensive for authors with many messages
    function getMessagesByAuthor(address author) 
        external 
        view 
        returns (uint256[] memory messageIds) 
    {
        uint256[] memory tempIds = new uint256[](messageCount);
        uint256 count = 0;
        
        for (uint256 i = 0; i < messageCount; i++) {
            if (messageExists[i] && messages[i].author == author && messages[i].isActive) {
                tempIds[count] = i;
                count++;
            }
        }
        
        // Create final array with exact size
        messageIds = new uint256[](count);
        for (uint256 i = 0; i < count; i++) {
            messageIds[i] = tempIds[i];
        }
        
        return messageIds;
    }
    
    /// @notice Get recent message IDs (up to last N messages)
    /// @param limit Maximum number of messages to return
    /// @return messageIds Array of recent message IDs
    function getRecentMessages(uint256 limit) 
        external 
        view 
        returns (uint256[] memory messageIds) 
    {
        if (messageCount == 0) {
            return new uint256[](0);
        }
        
        uint256 actualLimit = limit > messageCount ? messageCount : limit;
        uint256[] memory tempIds = new uint256[](actualLimit);
        uint256 count = 0;
        
        // Iterate backwards from newest messages
        for (uint256 i = messageCount; i > 0 && count < actualLimit; i--) {
            uint256 messageId = i - 1;
            if (messageExists[messageId] && messages[messageId].isActive) {
                tempIds[count] = messageId;
                count++;
            }
        }
        
        // Create final array with exact size
        messageIds = new uint256[](count);
        for (uint256 i = 0; i < count; i++) {
            messageIds[i] = tempIds[i];
        }
        
        return messageIds;
    }
}


