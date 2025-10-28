const { ethers } = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
  console.log("\n🚀 开始部署到 Zama FHE VM Testnet...\n");

  // 获取部署账户
  const [deployer] = await ethers.getSigners();
  console.log(`📝 部署账户: ${deployer.address}`);

  // 获取网络信息
  const network = await ethers.provider.getNetwork();
  console.log(`🌐 网络: ${network.name}`);
  console.log(`⛓️  Chain ID: ${network.chainId}`);

  // 获取账户余额
  const balance = await ethers.provider.getBalance(deployer.address);
  console.log(`💰 账户余额: ${ethers.formatEther(balance)} ETH\n`);

  // 检查余额
  if (balance === 0n) {
    console.error("❌ 账户余额为 0");
    console.error("📍 请从水龙头获取测试 ETH: https://faucet.zama.ai/");
    process.exit(1);
  }

  // 检查网络
  if (network.chainId !== 9001n) {
    console.error(`❌ 错误的网络！当前 Chain ID: ${network.chainId}，应该是 9001`);
    process.exit(1);
  }

  // 编译合约
  console.log("📦 编译合约...");
  const PrivacyVoting = await ethers.getContractFactory("PrivacyVoting");
  console.log("✅ 合约编译完成\n");

  // 部署合约
  console.log("⏳ 部署合约到 Zama FHE VM Testnet...");
  const privacyVoting = await PrivacyVoting.deploy();
  const deployTx = privacyVoting.deploymentTransaction();
  
  console.log(`📍 交易哈希: ${deployTx?.hash}`);
  console.log("⏳ 等待交易确认...\n");
  
  await privacyVoting.waitForDeployment();

  const contractAddress = await privacyVoting.getAddress();
  console.log(`✅ 合约部署成功！`);
  console.log(`📍 合约地址: ${contractAddress}\n`);

  // 验证部署
  console.log("🔍 验证部署...");
  try {
    const owner = await privacyVoting.owner();
    console.log(`✅ 合约 Owner: ${owner}`);

    const surveyCount = await privacyVoting.getSurveyCount();
    console.log(`✅ 初始调查数: ${surveyCount}\n`);
  } catch (error) {
    console.error("⚠️  验证失败，但合约已部署");
  }

  // 保存部署信息
  const deploymentInfo = {
    contractName: "PrivacyVoting",
    address: contractAddress,
    network: "Zama FHE VM Testnet",
    chainId: 9001,
    deployer: deployer.address,
    deploymentTime: new Date().toISOString(),
    blockNumber: await ethers.provider.getBlockNumber(),
    transactionHash: deployTx?.hash,
    blockExplorerUrl: `https://testnet-explorer.zama.ai/address/${contractAddress}`,
  };

  const deploymentPath = path.join(__dirname, "../deployment-fhevm.json");
  fs.writeFileSync(deploymentPath, JSON.stringify(deploymentInfo, null, 2));
  console.log(`📄 部署信息已保存到: deployment-fhevm.json\n`);

  console.log("🎉 部署完成！\n");
  console.log("📋 部署信息摘要:");
  console.log(`   合约地址: ${contractAddress}`);
  console.log(`   网络: Zama FHE VM Testnet`);
  console.log(`   Chain ID: 9001`);
  console.log(`   部署者: ${deployer.address}`);
  console.log(`   区块浏览器: ${deploymentInfo.blockExplorerUrl}\n`);

  console.log("📝 下一步:");
  console.log(`   1. 复制合约地址: ${contractAddress}`);
  console.log(`   2. 更新 src/config/fhevmConfig.ts 中的 CONTRACT_ADDRESS`);
  console.log(`   3. 运行 npm start 启动前端\n`);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("❌ 部署失败:", error);
    process.exit(1);
  });
