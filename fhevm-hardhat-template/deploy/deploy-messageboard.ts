import { DeployFunction } from "hardhat-deploy/types";
import { HardhatRuntimeEnvironment } from "hardhat/types";

const func: DeployFunction = async function (hre: HardhatRuntimeEnvironment) {
  const { deployer } = await hre.getNamedAccounts();
  const { deploy } = hre.deployments;

  const deployedMessageBoard = await deploy("MessageBoard", {
    from: deployer,
    args: [], // MessageBoard constructor has no arguments
    log: true,
    waitConfirmations: hre.network.name === "localhost" ? 1 : 3,
    gasLimit: 15000000, // Sepolia gas limit 上限为 16M，使用 15M
  });

  console.log(`MessageBoard contract deployed at: `, deployedMessageBoard.address);
  console.log(`Transaction hash: `, deployedMessageBoard.transactionHash);
};

export default func;
func.id = "deploy_messageBoard"; // id required to prevent reexecution
func.tags = ["MessageBoard"];
func.dependencies = []; // No dependencies


