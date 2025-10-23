import { ethers, upgrades } from "hardhat";
import { MerkleTree } from "merkletreejs";
import keccak256 from "keccak256";
import * as fs from "fs";

async function main() {
  console.log("🚀 Starting deployment to Sepolia...");

  const [deployer] = await ethers.getSigners();
  console.log("📝 Deploying with account:", deployer.address);
  
  // Check balance
  const balance = await ethers.provider.getBalance(deployer.address);
  console.log("💰 Account balance:", ethers.formatEther(balance), "ETH");

  // 1. Đọc whitelist từ file
  console.log("\n📖 Reading whitelist...");
  const whitelist = JSON.parse(fs.readFileSync("./whitelist.json", "utf8"));
  console.log("👥 Whitelist addresses:", whitelist.length);

  // 2. Tạo Merkle Tree
  console.log("\n🌳 Generating Merkle Tree...");
  const leaves = whitelist.map((item: any) => 
    keccak256(ethers.getAddress(item.address)) // Chuẩn hóa địa c hỉ
  );
  const tree = new MerkleTree(leaves, keccak256, { sortPairs: true });
  const merkleRoot = tree.getHexRoot();
  
  console.log("✅ Merkle Root:", merkleRoot);
  console.log("🍃 Number of leaves:", leaves.length);

  // 3. Deploy MyToken
  console.log("\n📦 Deploying MyToken...");
  const MyToken = await ethers.getContractFactory("MyToken");
  const token = await MyToken.deploy(
    "Capstone Token", 
    "CPT", 
    deployer.address // Admin address
  );
  await token.waitForDeployment();
  const tokenAddress = await token.getAddress();
  
  console.log("✅ MyToken deployed to:", tokenAddress);
  console.log("🏷️ Token name:", await token.name());
  console.log("🔤 Token symbol:", await token.symbol());

  // 4. Deploy AirDrop (Proxy)
  console.log("\n🎯 Deploying AirDrop (Upgradeable Proxy)...");
  const AirDrop = await ethers.getContractFactory("AirDrop");
  
  const airdrop = await upgrades.deployProxy(
    AirDrop,
    [
      tokenAddress,           // tokenAddress
      merkleRoot,             // root
      ethers.parseEther("10000"), // maxAmount (10,000 tokens)
      deployer.address        // admin
    ],
    { 
      initializer: "initialize",
      kind: "uups" // UUPS proxy pattern
    }
  );

  await airdrop.waitForDeployment();
  const airdropAddress = await airdrop.getAddress();
  
  console.log("✅ AirDrop Proxy deployed to:", airdropAddress);
  
  // Lấy implementation address
  const implementationAddress = await upgrades.erc1967.getImplementationAddress(airdropAddress);
  console.log("🔧 Implementation address:", implementationAddress);

  // 5. Grant MINTER_ROLE cho AirDrop contract
  console.log("\n🔐 Setting up permissions...");
  const MINTER_ROLE = await token.MINTER_ROLE();
  
  console.log("🎯 Granting MINTER_ROLE to AirDrop...");
  const grantTx = await token.grantRole(MINTER_ROLE, airdropAddress);
  await grantTx.wait();
  console.log("✅ MINTER_ROLE granted to AirDrop");

  // Verify role
  const hasRole = await token.hasRole(MINTER_ROLE, airdropAddress);
  console.log("✅ AirDrop has MINTER_ROLE:", hasRole);

  // 6. Generate test proofs và lưu deployment info
  console.log("\n📋 Generating test data...");
  
  const testData = whitelist.map((item: any, index: number) => {
    const leaf = keccak256(ethers.getAddress(item.address));
    const proof = tree.getHexProof(leaf);
    
    return {
      address: item.address,
      amount: item.amount,
      proof: proof,
      leaf: leaf
    };
  });

  // 7. Lưu deployment info
  const deploymentInfo = {
    network: "sepolia",
    timestamp: new Date().toISOString(),
    deployer: deployer.address,
    contracts: {
      MyToken: tokenAddress,
      AirDropProxy: airdropAddress,
      AirDropImplementation: implementationAddress
    },
    airdropConfig: {
      merkleRoot: merkleRoot,
      maxTokenPerWallet: ethers.parseEther("10000").toString(),
      tokenName: "Capstone Token",
      tokenSymbol: "CPT"
    },
    whitelist: testData,
    etherscanLinks: {
      token: `https://sepolia.etherscan.io/address/${tokenAddress}`,
      airdrop: `https://sepolia.etherscan.io/address/${airdropAddress}`,
      implementation: `https://sepolia.etherscan.io/address/${implementationAddress}`
    }
  };

  // Lưu file deployment info
  fs.writeFileSync(
    "deployment-sepolia.json",
    JSON.stringify(deploymentInfo, null, 2)
  );
  console.log("💾 Deployment info saved to: deployment-sepolia.json");

  // Lưu file test proofs riêng
  const testProofs = {
    merkleRoot: merkleRoot,
    testClaims: testData.slice(0, 3) // Lấy 3 cái đầu để test
  };
  
  fs.writeFileSync(
    "test-proofs.json",
    JSON.stringify(testProofs, null, 2)
  );
  console.log("🧪 Test proofs saved to: test-proofs.json");

  // 8. Summary
  console.log("\n🎉 DEPLOYMENT COMPLETED SUCCESSFULLY!");
  console.log("=========================================");
  console.log("🔗 MyToken:", tokenAddress);
  console.log("🔗 AirDrop Proxy:", airdropAddress);
  console.log("🔗 Implementation:", implementationAddress);
  console.log("🌳 Merkle Root:", merkleRoot);
  console.log("👑 Admin:", deployer.address);
  console.log("📊 Whitelist addresses:", whitelist.length);
  console.log("=========================================");
  console.log("\n📋 Next steps:");
  console.log("1. Verify contracts on Etherscan");
  console.log("2. Test claim functionality");
  console.log("3. Share whitelist proofs with users");
}

main().catch((error) => {
  console.error("❌ Deployment failed:", error);
  process.exitCode = 1;
});