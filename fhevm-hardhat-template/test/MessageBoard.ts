import { HardhatEthersSigner } from "@nomicfoundation/hardhat-ethers/signers";
import { ethers, fhevm } from "hardhat";
import { MessageBoard, MessageBoard__factory } from "../types";
import { expect } from "chai";

type Signers = {
  deployer: HardhatEthersSigner;
  alice: HardhatEthersSigner;
  bob: HardhatEthersSigner;
  charlie: HardhatEthersSigner;
};

async function deployFixture() {
  const factory = (await ethers.getContractFactory("MessageBoard")) as MessageBoard__factory;
  const messageBoardContract = (await factory.deploy()) as MessageBoard;
  const messageBoardContractAddress = await messageBoardContract.getAddress();

  return { messageBoardContract, messageBoardContractAddress };
}

/**
 * Helper function to convert text to encrypted euint64 segments
 * Simulates frontend text encoding process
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

/**
 * Helper function to decode segments back to text
 * Simulates frontend text decoding process
 */
function decodeSegmentsToText(segments: Uint8Array[], originalLength: number): string {
  const allBytes = new Uint8Array(originalLength);
  let offset = 0;
  
  for (const segment of segments) {
    const remaining = originalLength - offset;
    const copyLength = Math.min(8, remaining);
    
    for (let i = 0; i < copyLength; i++) {
      allBytes[offset + i] = segment[i];
    }
    
    offset += copyLength;
    if (offset >= originalLength) break;
  }
  
  return new TextDecoder().decode(allBytes);
}

describe("MessageBoard", function () {
  let signers: Signers;
  let messageBoardContract: MessageBoard;
  let messageBoardContractAddress: string;

  before(async function () {
    const ethSigners: HardhatEthersSigner[] = await ethers.getSigners();
    signers = { 
      deployer: ethSigners[0], 
      alice: ethSigners[1], 
      bob: ethSigners[2],
      charlie: ethSigners[3]
    };
  });

  beforeEach(async function () {
    // Check whether the tests are running against an FHEVM mock environment
    if (!fhevm.isMock) {
      console.warn(`This hardhat test suite cannot run on Sepolia Testnet`);
      this.skip();
    }

    ({ messageBoardContract, messageBoardContractAddress } = await deployFixture());
  });

  it("should initialize with zero messages", async function () {
    const messageCount = await messageBoardContract.messageCount();
    expect(messageCount).to.equal(0);
  });

  it("should post a message successfully", async function () {
    const messageText = "Hello, FHEVM World!";
    const segments = encodeTextToSegments(messageText);
    
    // Create encrypted inputs for each segment
    const encryptedSegments = [];
    const inputProofs = [];
    
    for (const segment of segments) {
      const segmentBigInt = BigInt("0x" + Array.from(segment).map(b => b.toString(16).padStart(2, '0')).join(''));
      
      const { handles, inputProof } = await fhevm.createEncryptedInput(
        messageBoardContractAddress,
        signers.alice.address
      ).add64(segmentBigInt).encrypt();
      
      encryptedSegments.push(handles[0]);
      inputProofs.push(inputProof);
    }
    
    // Post the message
    const tx = await messageBoardContract.connect(signers.alice).postMessage(
      encryptedSegments,
      inputProofs, 
      messageText.length
    );
    
    await tx.wait();
    
    // Check message count increased
    const messageCount = await messageBoardContract.messageCount();
    expect(messageCount).to.equal(1);
    
    // Check message exists
    const messageExists = await messageBoardContract.messageExists(0);
    expect(messageExists).to.be.true;
  });

  it("should retrieve message info correctly", async function () {
    const messageText = "Test message for info";
    const segments = encodeTextToSegments(messageText);
    
    // Create and post message
    const encryptedSegments = [];
    const inputProofs = [];
    
    for (const segment of segments) {
      const segmentBigInt = BigInt("0x" + Array.from(segment).map(b => b.toString(16).padStart(2, '0')).join(''));
      
      const { handles, inputProof } = await fhevm.createEncryptedInput(
        messageBoardContractAddress,
        signers.alice.address
      ).add64(segmentBigInt).encrypt();
      
      encryptedSegments.push(handles[0]);
      inputProofs.push(inputProof);
    }
    
    const tx = await messageBoardContract.connect(signers.alice).postMessage(
      encryptedSegments,
      inputProofs,
      messageText.length
    );
    
    const receipt = await tx.wait();
    const timestamp = (await ethers.provider.getBlock(receipt!.blockNumber))!.timestamp;
    
    // Get message info
    const [author, msgTimestamp, segmentCount, originalLength, isActive] = 
      await messageBoardContract.getMessageInfo(0);
    
    expect(author).to.equal(signers.alice.address);
    expect(msgTimestamp).to.equal(timestamp);
    expect(segmentCount).to.equal(segments.length);
    expect(originalLength).to.equal(messageText.length);
    expect(isActive).to.be.true;
  });

  it("should allow author to access their own message", async function () {
    const messageText = "Private message";
    const segments = encodeTextToSegments(messageText);
    
    // Create and post message
    const encryptedSegments = [];
    const inputProofs = [];
    
    for (const segment of segments) {
      const segmentBigInt = BigInt("0x" + Array.from(segment).map(b => b.toString(16).padStart(2, '0')).join(''));
      
      const { handles, inputProof } = await fhevm.createEncryptedInput(
        messageBoardContractAddress,
        signers.alice.address
      ).add64(segmentBigInt).encrypt();
      
      encryptedSegments.push(handles[0]);
      inputProofs.push(inputProof);
    }
    
    await messageBoardContract.connect(signers.alice).postMessage(
      encryptedSegments,
      inputProofs,
      messageText.length
    );
    
    // Check author access
    const hasAccess = await messageBoardContract.checkAccess(0, signers.alice.address);
    expect(hasAccess).to.be.true;
    
    // Author should be able to retrieve the message
    const [content, segmentCount, originalLength, author, timestamp] = 
      await messageBoardContract.connect(signers.alice).getMessage(0);
    
    expect(content.length).to.equal(segments.length);
    expect(author).to.equal(signers.alice.address);
    expect(originalLength).to.equal(messageText.length);
  });

  it("should prevent unauthorized access to messages", async function () {
    const messageText = "Secret message";
    const segments = encodeTextToSegments(messageText);
    
    // Create and post message as Alice
    const encryptedSegments = [];
    const inputProofs = [];
    
    for (const segment of segments) {
      const segmentBigInt = BigInt("0x" + Array.from(segment).map(b => b.toString(16).padStart(2, '0')).join(''));
      
      const { handles, inputProof } = await fhevm.createEncryptedInput(
        messageBoardContractAddress,
        signers.alice.address
      ).add64(segmentBigInt).encrypt();
      
      encryptedSegments.push(handles[0]);
      inputProofs.push(inputProof);
    }
    
    await messageBoardContract.connect(signers.alice).postMessage(
      encryptedSegments,
      inputProofs,
      messageText.length
    );
    
    // Bob should not have access
    const hasAccess = await messageBoardContract.checkAccess(0, signers.bob.address);
    expect(hasAccess).to.be.false;
    
    // Bob trying to get message should revert
    await expect(
      messageBoardContract.connect(signers.bob).getMessage(0)
    ).to.be.revertedWithCustomError(messageBoardContract, "UnauthorizedAccess");
  });

  it("should allow author to grant access to others", async function () {
    const messageText = "Shared message";
    const segments = encodeTextToSegments(messageText);
    
    // Create and post message as Alice
    const encryptedSegments = [];
    const inputProofs = [];
    
    for (const segment of segments) {
      const segmentBigInt = BigInt("0x" + Array.from(segment).map(b => b.toString(16).padStart(2, '0')).join(''));
      
      const { handles, inputProof } = await fhevm.createEncryptedInput(
        messageBoardContractAddress,
        signers.alice.address
      ).add64(segmentBigInt).encrypt();
      
      encryptedSegments.push(handles[0]);
      inputProofs.push(inputProof);
    }
    
    await messageBoardContract.connect(signers.alice).postMessage(
      encryptedSegments,
      inputProofs,
      messageText.length
    );
    
    // Grant access to Bob
    const tx = await messageBoardContract.connect(signers.alice).grantAccess(0, signers.bob.address);
    await tx.wait();
    
    // Bob should now have access
    const hasAccess = await messageBoardContract.checkAccess(0, signers.bob.address);
    expect(hasAccess).to.be.true;
    
    // Bob should be able to retrieve the message
    const [content, segmentCount, originalLength, author, timestamp] = 
      await messageBoardContract.connect(signers.bob).getMessage(0);
    
    expect(author).to.equal(signers.alice.address);
    expect(originalLength).to.equal(messageText.length);
  });

  it("should support batch access granting", async function () {
    const messageText = "Batch access message";
    const segments = encodeTextToSegments(messageText);
    
    // Create and post message as Alice
    const encryptedSegments = [];
    const inputProofs = [];
    
    for (const segment of segments) {
      const segmentBigInt = BigInt("0x" + Array.from(segment).map(b => b.toString(16).padStart(2, '0')).join(''));
      
      const { handles, inputProof } = await fhevm.createEncryptedInput(
        messageBoardContractAddress,
        signers.alice.address
      ).add64(segmentBigInt).encrypt();
      
      encryptedSegments.push(handles[0]);
      inputProofs.push(inputProof);
    }
    
    await messageBoardContract.connect(signers.alice).postMessage(
      encryptedSegments,
      inputProofs,
      messageText.length
    );
    
    // Grant access to both Bob and Charlie
    const users = [signers.bob.address, signers.charlie.address];
    const tx = await messageBoardContract.connect(signers.alice).batchGrantAccess(0, users);
    await tx.wait();
    
    // Both should have access
    const bobAccess = await messageBoardContract.checkAccess(0, signers.bob.address);
    const charlieAccess = await messageBoardContract.checkAccess(0, signers.charlie.address);
    
    expect(bobAccess).to.be.true;
    expect(charlieAccess).to.be.true;
  });

  it("should prevent non-authors from granting access", async function () {
    const messageText = "Owner only message";
    const segments = encodeTextToSegments(messageText);
    
    // Create and post message as Alice
    const encryptedSegments = [];
    const inputProofs = [];
    
    for (const segment of segments) {
      const segmentBigInt = BigInt("0x" + Array.from(segment).map(b => b.toString(16).padStart(2, '0')).join(''));
      
      const { handles, inputProof } = await fhevm.createEncryptedInput(
        messageBoardContractAddress,
        signers.alice.address
      ).add64(segmentBigInt).encrypt();
      
      encryptedSegments.push(handles[0]);
      inputProofs.push(inputProof);
    }
    
    await messageBoardContract.connect(signers.alice).postMessage(
      encryptedSegments,
      inputProofs,
      messageText.length
    );
    
    // Bob (non-author) trying to grant access should revert
    await expect(
      messageBoardContract.connect(signers.bob).grantAccess(0, signers.charlie.address)
    ).to.be.revertedWithCustomError(messageBoardContract, "NotMessageAuthor");
  });

  it("should allow author to deactivate messages", async function () {
    const messageText = "Temporary message";
    const segments = encodeTextToSegments(messageText);
    
    // Create and post message
    const encryptedSegments = [];
    const inputProofs = [];
    
    for (const segment of segments) {
      const segmentBigInt = BigInt("0x" + Array.from(segment).map(b => b.toString(16).padStart(2, '0')).join(''));
      
      const { handles, inputProof } = await fhevm.createEncryptedInput(
        messageBoardContractAddress,
        signers.alice.address
      ).add64(segmentBigInt).encrypt();
      
      encryptedSegments.push(handles[0]);
      inputProofs.push(inputProof);
    }
    
    await messageBoardContract.connect(signers.alice).postMessage(
      encryptedSegments,
      inputProofs,
      messageText.length
    );
    
    // Deactivate the message
    await messageBoardContract.connect(signers.alice).deactivateMessage(0);
    
    // Message info should show inactive
    const [, , , , isActive] = await messageBoardContract.getMessageInfo(0);
    expect(isActive).to.be.false;
    
    // Trying to get deactivated message should revert
    await expect(
      messageBoardContract.connect(signers.alice).getMessage(0)
    ).to.be.revertedWithCustomError(messageBoardContract, "MessageNotFound");
  });

  it("should get recent messages correctly", async function () {
    const messages = ["First message", "Second message", "Third message"];
    
    // Post multiple messages
    for (let i = 0; i < messages.length; i++) {
      const segments = encodeTextToSegments(messages[i]);
      const encryptedSegments = [];
      const inputProofs = [];
      
      for (const segment of segments) {
        const segmentBigInt = BigInt("0x" + Array.from(segment).map(b => b.toString(16).padStart(2, '0')).join(''));
        
        const { handles, inputProof } = await fhevm.createEncryptedInput(
          messageBoardContractAddress,
          signers.alice.address
        ).add64(segmentBigInt).encrypt();
        
        encryptedSegments.push(handles[0]);
        inputProofs.push(inputProof);
      }
      
      await messageBoardContract.connect(signers.alice).postMessage(
        encryptedSegments,
        inputProofs,
        messages[i].length
      );
    }
    
    // Get recent messages (limit 2)
    const recentIds = await messageBoardContract.getRecentMessages(2);
    
    expect(recentIds.length).to.equal(2);
    // Should be in reverse order (newest first)
    expect(recentIds[0]).to.equal(2); // Third message
    expect(recentIds[1]).to.equal(1); // Second message
  });

  it("should handle empty message posting rejection", async function () {
    await expect(
      messageBoardContract.connect(signers.alice).postMessage([], [], 0)
    ).to.be.revertedWithCustomError(messageBoardContract, "EmptyMessage");
  });

  it("should handle non-existent message queries", async function () {
    await expect(
      messageBoardContract.getMessageInfo(999)
    ).to.be.revertedWithCustomError(messageBoardContract, "MessageNotFound");
    
    await expect(
      messageBoardContract.connect(signers.alice).getMessage(999)
    ).to.be.revertedWithCustomError(messageBoardContract, "MessageNotFound");
  });
});


