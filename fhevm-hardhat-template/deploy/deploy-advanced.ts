import { DeployFunction } from "hardhat-deploy/types";
import { HardhatRuntimeEnvironment } from "hardhat/types";

const func: DeployFunction = async function (hre: HardhatRuntimeEnvironment) {
  const { deployer } = await hre.getNamedAccounts();
  const { deploy } = hre.deployments;

  const deployedMessageBoardAdvanced = await deploy("MessageBoardAdvanced", {
    from: deployer,
    args: [],
    log: true,
    gasLimit: 30000000, // 增加 gas 限制
  });

  console.log(`MessageBoardAdvanced contract deployed at: `, deployedMessageBoardAdvanced.address);
  console.log(`Transaction hash: `, deployedMessageBoardAdvanced.transactionHash);
};

export default func;
func.id = "deploy_messageBoardAdvanced";
func.tags = ["MessageBoardAdvanced"];
func.dependencies = [];

