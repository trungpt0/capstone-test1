import { ethers, upgrades } from "hardhat";
import * as fs from "fs";

async function main() {
  console.log("🧪 Testing Proxy Upgrade on Sepolia...");

  const [deployer] = await ethers.getSigners();
  console.log("🔑 Testing with account:", deployer.address);

  // Load deployment info
  const deploymentInfo = JSON.parse(fs.readFileSync("./deployment-sepolia.json", "utf8"));
  const proxyAddress = deploymentInfo.contracts.AirDropProxy;

  console.log("🔗 Proxy address:", proxyAddress);
  console.log("🔗 Implementation address:", deploymentInfo.contracts.AirDropImplementation);

  // 1. Test basic proxy functionality
  console.log("\n1. 🔍 Testing basic proxy functionality...");
  
  const AirDrop = await ethers.getContractFactory("AirDrop");
  const airdrop = AirDrop.attach(proxyAddress);

  // Kiểm tra state variables
  const merkleRoot = await airdrop.merkleRoot();
  const maxPerWallet = await airdrop.maxTokenPerWallet();
  const tokenAddress = await airdrop.token();

  console.log("✅ Merkle Root:", merkleRoot);
  console.log("✅ Max per wallet:", ethers.formatEther(maxPerWallet));
  console.log("✅ Token address:", tokenAddress);
  console.log("✅ Admin role check:", await airdrop.hasRole(await airdrop.ADMIN_ROLE(), deployer.address));

  // 2. Test upgrade capability
  console.log("\n2. 🔄 Testing upgrade capability...");
  
  try {
    // Giả sử chúng ta có AirDropV2
    // const AirDropV2 = await ethers.getContractFactory("AirDropV2");
    
    // Validate upgrade trước
    // await upgrades.validateUpgrade(proxyAddress, AirDropV2);
    // console.log("✅ Upgrade validation passed");

    // Thực hiện upgrade
    // console.log("🔄 Performing upgrade...");
    // const airdropV2 = await upgrades.upgradeProxy(proxyAddress, AirDropV2);
    // console.log("✅ Upgrade successful");
    
    // Kiểm tra implementation mới
    // const newImplementation = await upgrades.erc1967.getImplementationAddress(proxyAddress);
    // console.log("🔧 New implementation:", newImplementation);

    console.log("⚠️ Upgrade test skipped - No V2 contract available");
    
  } catch (error: any) {
    console.error("❌ Upgrade test failed:", error.message);
  }

  // 3. Test proxy storage layout
  console.log("\n3. 💾 Testing storage layout...");
  
  const implementationAddress = await upgrades.erc1967.getImplementationAddress(proxyAddress);
  console.log("🔧 Current implementation:", implementationAddress);
  
  const adminAddress = await upgrades.erc1967.getAdminAddress(proxyAddress);
  console.log("👑 Proxy admin:", adminAddress); // UUPS should be ZeroAddress

  // 4. Test claim through proxy (end-to-end)
  console.log("\n4. 🎯 Testing claim through proxy...");
  
  try {
    // Load test data
    const testProofs = JSON.parse(fs.readFileSync("./test-proofs.json", "utf8"));
    const testClaim = testProofs.testClaims[0];

    console.log("👤 Test address:", testClaim.address);
    console.log("💰 Claim amount:", testClaim.amount);

    // Tìm signer phù hợp
    const signers = await ethers.getSigners();
    let testSigner = signers[0];
    
    for (const signer of signers) {
      if (signer.address.toLowerCase() === testClaim.address.toLowerCase()) {
        testSigner = signer;
        break;
      }
    }

    // Kiểm tra trước khi claim
    const claimedBefore = await airdrop.claimed(testSigner.address);
    console.log("📊 Claimed before:", ethers.formatEther(claimedBefore));

    if (claimedBefore > 0) {
      console.log("💡 Address already claimed, testing state preservation");
    } else {
      console.log("🎯 Attempting new claim...");
      const claimTx = await airdrop.connect(testSigner).claim(
        testClaim.proof,
        ethers.parseEther(testClaim.amount)
      );
      
      const receipt = await claimTx.wait();
      console.log("✅ Claim successful, TX:", receipt.hash);
      
      const claimedAfter = await airdrop.claimed(testSigner.address);
      console.log("📊 Claimed after:", ethers.formatEther(claimedAfter));
    }

  } catch (error: any) {
    console.error("❌ Claim test failed:", error.message);
  }

  console.log("\n🎉 Proxy upgrade testing completed!");
}

main().catch(console.error);