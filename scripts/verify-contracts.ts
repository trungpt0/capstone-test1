import { run } from "hardhat";
import * as fs from "fs";

async function main() {
  console.log("🔍 Verifying contracts on Etherscan...");

  // Load deployment info
  let deploymentInfo: any;
  try {
    deploymentInfo = JSON.parse(fs.readFileSync("./deployment-sepolia.json", "utf8"));
  } catch (error) {
    console.error("❌ Cannot read deployment-sepolia.json");
    console.error("💡 Run deployment script first");
    process.exit(1);
  }

  const tokenAddress = deploymentInfo.contracts.MyToken;
  const implementationAddress = deploymentInfo.contracts.AirDropImplementation;
  const deployerAddress = deploymentInfo.deployer;

  // Verify MyToken
  console.log("📦 Verifying MyToken...");
  try {
    await run("verify:verify", {
      address: tokenAddress,
      constructorArguments: [
        "Capstone Token",
        "CPT", 
        deployerAddress
      ],
    });
    console.log("✅ MyToken verified");
  } catch (error: any) {
    if (error.message.includes("Already Verified")) {
      console.log("✅ MyToken already verified");
    } else {
      console.log("⚠️ MyToken verification error:", error.message);
    }
  }

  // Verify Implementation contract
  console.log("🔧 Verifying Implementation...");
  try {
    await run("verify:verify", {
      address: implementationAddress,
    });
    console.log("✅ Implementation verified");
  } catch (error: any) {
    if (error.message.includes("Already Verified")) {
      console.log("✅ Implementation already verified");
    } else {
      console.log("⚠️ Implementation verification error:", error.message);
    }
  }

  console.log("\n🌐 Etherscan Links:");
  console.log("🔗 Token:", deploymentInfo.etherscanLinks.token);
  console.log("🔗 Airdrop:", deploymentInfo.etherscanLinks.airdrop);
  console.log("🔗 Implementation:", deploymentInfo.etherscanLinks.implementation);
}

main().catch(console.error);