import { ethers } from "hardhat";
import * as dotenv from "dotenv";

dotenv.config();

async function main() {
  const provider = new ethers.JsonRpcProvider(process.env.SEPOLIA_RPC_URL);
  const wallet = new ethers.Wallet(process.env.PRIVATE_KEY!, provider);

  console.log("🚀 Deploying contracts with wallet:", wallet.address);

  // Deploy MyToken
  const MyToken = await ethers.getContractFactory("MyToken", wallet);
  const token = await MyToken.deploy("CapstoneToken", "CPT");
  await token.waitForDeployment();
  const tokenAddress = await token.getAddress();
  console.log("MyToken deployed at:", tokenAddress);

  const merkleRoot = "0x6f508d37cb2cdb613b305bc0382b5b4772e06dc93918901d292c96bc94564fb2";

  // Deploy AirDrop
  const AirDrop = await ethers.getContractFactory("AirDrop", wallet);
  const airdrop = await AirDrop.deploy(tokenAddress, merkleRoot, 3);
  await airdrop.waitForDeployment();
  const airdropAddress = await airdrop.getAddress();
  console.log("AirDrop deployed at:", airdropAddress);

  const MINTER_ROLE = ethers.id("MINTER_ROLE");
  const tx = await token.grantRole(MINTER_ROLE, airdropAddress);
  await tx.wait();
  console.log("Granted MINTER_ROLE to AirDrop contract");

  console.log("\n🎉 DEPLOY SUCCESSFUL!");
  console.log("📜 MyToken:", tokenAddress);
  console.log("📜 AirDrop:", airdropAddress);
}

main().catch((error) => {
  console.error("❌ Deployment failed:", error);
  process.exitCode = 1;
});
