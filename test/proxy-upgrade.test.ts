import { expect } from "chai";
import { ethers, upgrades } from "hardhat";
import { MerkleTree } from "merkletreejs";
import keccak256 from "keccak256";

describe("Proxy Upgrade Functionality", function () {
  let token: any;
  let airdropV1: any;
  let airdropV2: any;
  let owner: any, user1: any;
  let tree: MerkleTree;

  beforeEach(async function () {
    [owner, user1] = await ethers.getSigners();

    // Tạo Merkle Tree
    const whitelist = [{ address: user1.address, amount: "1000" }];
    const leaves = whitelist.map(item => keccak256(ethers.getAddress(item.address)));
    tree = new MerkleTree(leaves, keccak256, { sortPairs: true });
    const merkleRoot = tree.getHexRoot();

    // Deploy MyToken
    const MyToken = await ethers.getContractFactory("MyToken");
    token = await MyToken.deploy("Test Token", "TEST", owner.address);

    // Deploy AirDrop V1
    const AirDropV1 = await ethers.getContractFactory("AirDrop");
    airdropV1 = await upgrades.deployProxy(
      AirDropV1,
      [
        await token.getAddress(),
        merkleRoot,
        ethers.parseEther("10000"),
        owner.address
      ],
      { kind: "uups" }
    );

    await token.grantRole(await token.MINTER_ROLE(), await airdropV1.getAddress());
  });

  it("should upgrade to V2 successfully", async function () {
    // Claim một ít token trước khi upgrade (test data preservation)
    const leaf = keccak256(ethers.getAddress(user1.address));
    const proof = tree.getHexProof(leaf);
    
    await airdropV1.connect(user1).claim(proof, ethers.parseEther("500"));
    const claimedBefore = await airdropV1.claimed(user1.address);

    // Upgrade lên V2
    const AirDropV2 = await ethers.getContractFactory("AirDropV2"); // Giả sử có V2
    airdropV2 = await upgrades.upgradeProxy(await airdropV1.getAddress(), AirDropV2);

    // Kiểm tra data được bảo toàn
    expect(await airdropV2.claimed(user1.address)).to.equal(claimedBefore);
    expect(await airdropV2.merkleRoot()).to.equal(await airdropV1.merkleRoot());
    expect(await airdropV2.maxTokenPerWallet()).to.equal(await airdropV1.maxTokenPerWallet());

    // Kiểm tra implementation address thay đổi
    const v1Implementation = await upgrades.erc1967.getImplementationAddress(await airdropV1.getAddress());
    const v2Implementation = await upgrades.erc1967.getImplementationAddress(await airdropV2.getAddress());
    expect(v1Implementation).to.not.equal(v2Implementation);
    console.log("🔄 Implementation upgraded:", v1Implementation, "→", v2Implementation);
  });

  it("should work with V2 features after upgrade", async function () {
    // Giả sử V2 có hàm mới
    const AirDropV2 = await ethers.getContractFactory("AirDropV2");
    airdropV2 = await upgrades.upgradeProxy(await airdropV1.getAddress(), AirDropV2);

    // Test tính năng mới của V2
    // Ví dụ: V2 có hàm getVersion()
    // expect(await airdropV2.getVersion()).to.equal("v2.0");
  });

  it("should reject upgrade from non-admin", async function () {
    const AirDropV2 = await ethers.getContractFactory("AirDropV2");
    
    await expect(
      upgrades.upgradeProxy(await airdropV1.getAddress(), AirDropV2.connect(user1))
    ).to.be.revertedWithCustomError(airdropV1, "AccessControlUnauthorizedAccount");
  });
});