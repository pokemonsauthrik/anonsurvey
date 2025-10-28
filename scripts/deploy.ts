import { ethers } from "hardhat";

async function main() {
  console.log("🚀 开始部署 PrivacyVotingFHE 合约...");

  const PrivacyVotingFHE = await ethers.getContractFactory("PrivacyVotingFHE");
  const privacyVoting = await PrivacyVotingFHE.deploy();

  await privacyVoting.waitForDeployment();

  const address = await privacyVoting.getAddress();
  console.log("✅ 合约部署成功！");
  console.log("📍 合约地址:", address);
  console.log("🔗 Sepolia Etherscan: https://sepolia.etherscan.io/address/" + address);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
