const hre = require("hardhat");

async function main() {
  console.log("Deploying MessageBoard contract...");
  
  const MessageBoard = await hre.ethers.getContractFactory("MessageBoard");
  const messageBoard = await MessageBoard.deploy();
  
  await messageBoard.waitForDeployment();
  
  const address = await messageBoard.getAddress();
  console.log("MessageBoard deployed to:", address);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
