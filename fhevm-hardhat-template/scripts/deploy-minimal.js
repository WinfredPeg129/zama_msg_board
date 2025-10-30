async function main() {
  const MessageBoardMinimal = await ethers.getContractFactory("MessageBoardMinimal");
  console.log("Deploying MessageBoardMinimal contract...");

  const contract = await MessageBoardMinimal.deploy();
  await contract.waitForDeployment();

  const address = await contract.getAddress();
  console.log("MessageBoardMinimal deployed to:", address);
  console.log("Transaction hash:", contract.deploymentTransaction().hash);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });

