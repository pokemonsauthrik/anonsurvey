const hre = require("hardhat");
const fs = require("fs");

async function main() {
    console.log("🚀 开始部署 PrivacyVoting 合约到 Sepolia + FHE VM...\n");

    // ==================== 第一步：检查网络和账户 ====================
    console.log("📋 第一步：检查网络和账户");
    console.log("━".repeat(60));

    const [deployer] = await hre.ethers.getSigners();
    const network = await hre.ethers.provider.getNetwork();

    console.log(`✅ 网络名称: ${hre.network.name}`);
    console.log(`✅ 链 ID: ${network.chainId}`);
    console.log(`✅ 部署者地址: ${deployer.address}`);

    // 检查余额
    const balance = await hre.ethers.provider.getBalance(deployer.address);
    const balanceEth = hre.ethers.formatEther(balance);
    console.log(`✅ 账户余额: ${balanceEth} ETH`);

    if (parseFloat(balanceEth) < 0.01) {
        console.log("\n⚠️  警告：账户余额不足！");
        console.log("请访问 Sepolia Faucet 获取测试 ETH:");
        console.log("https://www.alchemy.com/faucets/ethereum-sepolia");
        process.exit(1);
    }

    // ==================== 第二步：编译合约 ====================
    console.log("\n📋 第二步：编译合约");
    console.log("━".repeat(60));

    const PrivacyVoting = await hre.ethers.getContractFactory("PrivacyVoting");
    console.log("✅ 合约工厂已加载");

    // ==================== 第三步：部署合约 ====================
    console.log("\n📋 第三步：部署合约");
    console.log("━".repeat(60));

    console.log("⏳ 正在部署 PrivacyVoting 合约...");
    const contract = await PrivacyVoting.deploy();
    const txHash = contract.deploymentTransaction()?.hash;
    console.log(`✅ 合约已提交，交易哈希: ${txHash}`);

    console.log("⏳ 等待部署确认...");
    await contract.waitForDeployment();
    const contractAddress = await contract.getAddress();

    console.log(`✅ 合约部署成功！`);
    console.log(`📍 合约地址: ${contractAddress}`);

    // ==================== 第四步：验证部署 ====================
    console.log("\n📋 第四步：验证部署");
    console.log("━".repeat(60));

    const deployedCode = await hre.ethers.provider.getCode(contractAddress);
    if (deployedCode === "0x") {
        console.log("❌ 合约部署失败！");
        process.exit(1);
    }
    console.log(`✅ 合约代码已验证（字节码长度: ${deployedCode.length}）`);

    // ==================== 第五步：测试基本功能 ====================
    console.log("\n📋 第五步：测试基本功能");
    console.log("━".repeat(60));

    try {
        const surveyCount = await contract.getSurveyCount();
        console.log(`✅ 初始调查数: ${surveyCount}`);

        const owner = await contract.owner();
        console.log(`✅ 合约所有者: ${owner}`);
        console.log(`✅ 所有者验证: ${owner === deployer.address ? "✓ 正确" : "✗ 错误"}`);
    } catch (error) {
        console.log("⚠️  无法调用合约函数（可能是 FHE VM 环境问题）");
    }

    // ==================== 第六步：保存部署信息 ====================
    console.log("\n📋 第六步：保存部署信息");
    console.log("━".repeat(60));

    const blockNumber = await hre.ethers.provider.getBlockNumber();
    const receipt = await hre.ethers.provider.getTransactionReceipt(txHash);

    const deploymentInfo = {
        contractName: "PrivacyVoting",
        address: contractAddress,
        network: hre.network.name,
        chainId: Number(network.chainId),
        deployer: deployer.address,
        deploymentTime: new Date().toISOString(),
        blockNumber: Number(blockNumber),
        transactionHash: txHash,
        gasUsed: receipt?.gasUsed ? receipt.gasUsed.toString() : "unknown",
    };

    fs.writeFileSync(
        "deployment.json",
        JSON.stringify(deploymentInfo, null, 2)
    );

    console.log("✅ 部署信息已保存到 deployment.json");

    // ==================== 第七步：生成验证命令 ====================
    console.log("\n📋 第七步：生成验证命令");
    console.log("━".repeat(60));

    const verifyCommand = `npx hardhat verify --network sepolia ${contractAddress}`;
    console.log("验证合约命令（可选）:");
    console.log(verifyCommand);

    // ==================== 总结 ====================
    console.log("\n" + "═".repeat(60));
    console.log("🎉 部署完成！");
    console.log("═".repeat(60));
    console.log("\n📊 部署信息总结:");
    console.log(JSON.stringify(deploymentInfo, null, 2));

    console.log("\n🔗 区块浏览器链接:");
    console.log(`https://sepolia.etherscan.io/address/${contractAddress}`);

    console.log("\n📚 后续步骤:");
    console.log("1. ✅ 合约已部署到 Sepolia + FHE VM");
    console.log("2. ⏳ 下一步：开发前端应用");
    console.log("3. ⏳ 集成 Web3 钱包（MetaMask）");
    console.log("4. ⏳ 创建投票界面");
    console.log("5. ⏳ 部署前端到 Vercel/Netlify");

    return contractAddress;
}

main()
    .then((address) => {
        console.log("\n✅ 脚本执行成功！");
        process.exit(0);
    })
    .catch((error) => {
        console.error("\n❌ 错误:", error);
        process.exit(1);
    });
