import { DeployFunction } from "hardhat-deploy/types";
import { HardhatRuntimeEnvironment } from "hardhat/types";

const func: DeployFunction = async function (hre: HardhatRuntimeEnvironment) {
  const { deployer } = await hre.getNamedAccounts();
  const { deploy } = hre.deployments;

  const deployedMessageBoardMedium = await deploy("MessageBoardMedium", {
    from: deployer,
    args: [],
    log: true,
    gasLimit: 25000000, // 增加 gas 限制
  });

  console.log(`MessageBoardMedium contract deployed at: `, deployedMessageBoardMedium.address);
  console.log(`Transaction hash: `, deployedMessageBoardMedium.transactionHash);
};

export default func;
func.id = "deploy_messageBoardMedium";
func.tags = ["MessageBoardMedium"];
func.dependencies = [];

