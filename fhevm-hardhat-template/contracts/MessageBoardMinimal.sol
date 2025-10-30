// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {FHE, euint64, externalEuint64} from "@fhevm/solidity/lib/FHE.sol";
import {SepoliaConfig} from "@fhevm/solidity/config/ZamaConfig.sol";

/// @title Minimal Message Board for testing
contract MessageBoardMinimal is SepoliaConfig {
    euint64 private _message;

    function postMessage(externalEuint64 encryptedMessage, bytes calldata inputProof) external {
        euint64 message = FHE.fromExternal(encryptedMessage, inputProof);
        _message = message;
        FHE.allowThis(_message);
        FHE.allow(_message, msg.sender);
    }

    function getMessage() external view returns (euint64) {
        require(FHE.isSenderAllowed(_message), "Not authorized");
        return _message;
    }
}

