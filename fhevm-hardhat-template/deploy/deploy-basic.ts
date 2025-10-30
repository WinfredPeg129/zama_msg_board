import { DeployFunction } from "hardhat-deploy/types";
import { HardhatRuntimeEnvironment } from "hardhat/types";

const func: DeployFunction = async function (hre: HardhatRuntimeEnvironment) {
  const { deployer } = await hre.getNamedAccounts();
  const { deploy } = hre.deployments;

  const deployedMessageBoardBasic = await deploy("MessageBoardBasic", {
    from: deployer,
    args: [],
    log: true,
    gasLimit: 20000000, // 设置合理的 gas 限制
  });

  console.log(`MessageBoardBasic contract deployed at: `, deployedMessageBoardBasic.address);
  console.log(`Transaction hash: `, deployedMessageBoardBasic.transactionHash);
};

export default func;
func.id = "deploy_messageBoardBasic";
func.tags = ["MessageBoardBasic"];
func.dependencies = [];

