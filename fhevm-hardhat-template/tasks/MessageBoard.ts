import { task } from "hardhat/config";
import { HardhatRuntimeEnvironment } from "hardhat/types";

/**
 * Helper function to convert text to encrypted segments
 */
function encodeTextToSegments(text: string): Uint8Array[] {
  const textBytes = new TextEncoder().encode(text);
  const segments: Uint8Array[] = [];
  
  for (let i = 0; i < textBytes.length; i += 8) {
    const chunk = new Uint8Array(8);
    const end = Math.min(i + 8, textBytes.length);
    
    for (let j = 0; j < end - i; j++) {
      chunk[j] = textBytes[i + j];
    }
    
    segments.push(chunk);
  }
  
  return segments;
}

task("messageboard:post", "Post a new encrypted message")
  .addParam("message", "The message text to post")
  .setAction(async (taskArgs, hre: HardhatRuntimeEnvironment) => {
    const messageText = taskArgs.message;
    
    if (messageText.length > 280) {
      console.error("Message too long! Maximum 280 characters allowed.");
      return;
    }
    
    const messageBoardContract = await hre.ethers.getContract("MessageBoard");
    const [signer] = await hre.ethers.getSigners();
    
    console.log(`Posting message: "${messageText}"`);
    console.log(`From: ${signer.address}`);
    
    try {
      // Encode text to segments
      const segments = encodeTextToSegments(messageText);
      console.log(`Message will be stored in ${segments.length} segments`);
      
      if (hre.network.name === "localhost") {
        // Use Mock Utils for local development
        const { fhevm } = hre;
        const contractAddress = await messageBoardContract.getAddress();
        
        const encryptedSegments = [];
        const inputProofs = [];
        
        for (const segment of segments) {
          const segmentBigInt = BigInt("0x" + Array.from(segment).map(b => b.toString(16).padStart(2, '0')).join(''));
          
          const { handles, inputProof } = await fhevm.createEncryptedInput(
            contractAddress,
            signer.address
          ).add64(segmentBigInt).encrypt();
          
          encryptedSegments.push(handles[0]);
          inputProofs.push(inputProof);
        }
        
        const tx = await messageBoardContract.postMessage(
          encryptedSegments,
          inputProofs,
          messageText.length
        );
        
        console.log(`Transaction hash: ${tx.hash}`);
        
        const receipt = await tx.wait();
        console.log(`Message posted! Gas used: ${receipt?.gasUsed}`);
        
        // Get message ID from events
        const messageCount = await messageBoardContract.messageCount();
        console.log(`Message ID: ${messageCount - 1n}`);
        
      } else {
        console.error("This task currently only supports localhost network with FHEVM mock.");
        console.log("For Sepolia, use the frontend interface.");
      }
    } catch (error) {
      console.error("Failed to post message:", error);
    }
  });

task("messageboard:info", "Get message information")
  .addParam("id", "Message ID", "0")
  .setAction(async (taskArgs, hre: HardhatRuntimeEnvironment) => {
    const messageId = parseInt(taskArgs.id);
    const messageBoardContract = await hre.ethers.getContract("MessageBoard");
    
    try {
      const [author, timestamp, segmentCount, originalLength, isActive] = 
        await messageBoardContract.getMessageInfo(messageId);
      
      console.log(`Message ID: ${messageId}`);
      console.log(`Author: ${author}`);
      console.log(`Timestamp: ${new Date(Number(timestamp) * 1000).toLocaleString()}`);
      console.log(`Segments: ${segmentCount}`);
      console.log(`Original Length: ${originalLength} bytes`);
      console.log(`Active: ${isActive}`);
      
    } catch (error) {
      console.error(`Message ${messageId} not found or error occurred:`, error);
    }
  });

task("messageboard:grant", "Grant access to a message")
  .addParam("id", "Message ID")
  .addParam("user", "User address to grant access")
  .setAction(async (taskArgs, hre: HardhatRuntimeEnvironment) => {
    const messageId = parseInt(taskArgs.id);
    const userAddress = taskArgs.user;
    
    const messageBoardContract = await hre.ethers.getContract("MessageBoard");
    const [signer] = await hre.ethers.getSigners();
    
    try {
      console.log(`Granting access to message ${messageId} for user ${userAddress}`);
      
      const tx = await messageBoardContract.grantAccess(messageId, userAddress);
      console.log(`Transaction hash: ${tx.hash}`);
      
      const receipt = await tx.wait();
      console.log(`Access granted! Gas used: ${receipt?.gasUsed}`);
      
    } catch (error) {
      console.error("Failed to grant access:", error);
    }
  });

task("messageboard:check-access", "Check if user has access to a message")
  .addParam("id", "Message ID")
  .addParam("user", "User address to check")
  .setAction(async (taskArgs, hre: HardhatRuntimeEnvironment) => {
    const messageId = parseInt(taskArgs.id);
    const userAddress = taskArgs.user;
    
    const messageBoardContract = await hre.ethers.getContract("MessageBoard");
    
    try {
      const hasAccess = await messageBoardContract.checkAccess(messageId, userAddress);
      
      console.log(`User ${userAddress} ${hasAccess ? 'HAS' : 'DOES NOT HAVE'} access to message ${messageId}`);
      
    } catch (error) {
      console.error("Failed to check access:", error);
    }
  });

task("messageboard:recent", "Get recent messages")
  .addOptionalParam("limit", "Maximum number of messages to return", "10")
  .setAction(async (taskArgs, hre: HardhatRuntimeEnvironment) => {
    const limit = parseInt(taskArgs.limit);
    const messageBoardContract = await hre.ethers.getContract("MessageBoard");
    
    try {
      const messageIds = await messageBoardContract.getRecentMessages(limit);
      
      console.log(`Found ${messageIds.length} recent messages:`);
      
      for (const messageId of messageIds) {
        const [author, timestamp, segmentCount, originalLength, isActive] = 
          await messageBoardContract.getMessageInfo(messageId);
        
        console.log(`\nMessage ${messageId}:`);
        console.log(`  Author: ${author}`);
        console.log(`  Time: ${new Date(Number(timestamp) * 1000).toLocaleString()}`);
        console.log(`  Length: ${originalLength} bytes`);
        console.log(`  Active: ${isActive}`);
      }
      
    } catch (error) {
      console.error("Failed to get recent messages:", error);
    }
  });

task("messageboard:stats", "Get message board statistics")
  .setAction(async (taskArgs, hre: HardhatRuntimeEnvironment) => {
    const messageBoardContract = await hre.ethers.getContract("MessageBoard");
    
    try {
      const messageCount = await messageBoardContract.messageCount();
      const contractAddress = await messageBoardContract.getAddress();
      
      console.log(`MessageBoard Contract: ${contractAddress}`);
      console.log(`Total Messages: ${messageCount}`);
      console.log(`Max Segments per Message: ${await messageBoardContract.MAX_SEGMENTS()}`);
      console.log(`Max Message Length: ${await messageBoardContract.MAX_SEGMENTS() * 8} bytes (~280 chars)`);
      
      // Count active messages
      let activeCount = 0;
      for (let i = 0; i < messageCount; i++) {
        try {
          const [, , , , isActive] = await messageBoardContract.getMessageInfo(i);
          if (isActive) activeCount++;
        } catch {
          // Skip non-existent messages
        }
      }
      
      console.log(`Active Messages: ${activeCount}`);
      console.log(`Inactive Messages: ${Number(messageCount) - activeCount}`);
      
    } catch (error) {
      console.error("Failed to get statistics:", error);
    }
  });


