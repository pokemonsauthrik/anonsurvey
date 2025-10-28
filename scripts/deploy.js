const hre = require("hardhat");

async function main() {
  console.log("🚀 开始部署 PrivacyVoting 合约...");

  // 获取部署账户
  const [deployer] = await hre.ethers.getSigners();
  console.log(`📍 部署账户: ${deployer.address}`);

  // 获取账户余额
  const balance = await hre.ethers.provider.getBalance(deployer.address);
  console.log(`💰 账户余额: ${hre.ethers.formatEther(balance)} ETH`);

  // 部署合约
  const PrivacyVoting = await hre.ethers.getContractFactory("PrivacyVoting");
  const privacyVoting = await PrivacyVoting.deploy();

  await privacyVoting.waitForDeployment();

  const contractAddress = await privacyVoting.getAddress();
  console.log(`✅ PrivacyVoting 合约已部署到: ${contractAddress}`);

  // 保存部署信息
  const deploymentInfo = {
    network: hre.network.name,
    contractAddress: contractAddress,
    deployer: deployer.address,
    deploymentTime: new Date().toISOString(),
    blockNumber: await hre.ethers.provider.getBlockNumber(),
  };

  const fs = require("fs");
  fs.writeFileSync(
    "deployment.json",
    JSON.stringify(deploymentInfo, null, 2)
  );

  console.log("\n📋 部署信息已保存到 deployment.json");
  console.log(JSON.stringify(deploymentInfo, null, 2));

  // 验证合约
  if (hre.network.name === "sepolia") {
    console.log("\n⏳ 等待 5 个区块确认后进行验证...");
    await new Promise((resolve) => setTimeout(resolve, 30000));

    try {
      console.log("🔍 正在验证合约...");
      await hre.run("verify:verify", {
        address: contractAddress,
        constructorArguments: [],
      });
      console.log("✅ 合约验证成功！");
    } catch (error) {
      console.log("⚠️ 合约验证失败:", error.message);
    }
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
