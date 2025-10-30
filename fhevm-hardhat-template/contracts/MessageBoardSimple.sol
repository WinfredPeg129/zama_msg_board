// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {FHE, euint32, externalEuint32, euint64, externalEuint64} from "@fhevm/solidity/lib/FHE.sol";
import {SepoliaConfig} from "@fhevm/solidity/config/ZamaConfig.sol";

/// @title Simple Message Board for testing
contract MessageBoardSimple is SepoliaConfig {
    euint32 private _messageCount;
    euint64 private _message;

    event MessagePosted(address indexed author, uint256 timestamp);

    function getMessageCount() external view returns (euint32) {
        return _messageCount;
    }

    function getMessage() external view returns (euint64) {
        require(FHE.isSenderAllowed(_message), "Not authorized");
        return _message;
    }

    function postMessage(externalEuint64 encryptedMessage, bytes calldata inputProof) external {
        euint64 message = FHE.fromExternal(encryptedMessage, inputProof);
        _message = message;
        _messageCount = FHE.add(_messageCount, FHE.asEuint32(1));

        FHE.allowThis(_message);
        FHE.allowThis(_messageCount);
        FHE.allow(_message, msg.sender);
        FHE.allow(_messageCount, msg.sender);

        emit MessagePosted(msg.sender, block.timestamp);
    }
}

