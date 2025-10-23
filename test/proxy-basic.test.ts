import { expect } from "chai";
import { ethers, upgrades } from "hardhat";
import { MerkleTree } from "merkletreejs";
import keccak256 from "keccak256";

describe("Proxy Basic Functionality", function () {
  let token: any;
  let airdrop: any;
  let airdropV2: any;
  let owner: any, user1: any;
  let tree: MerkleTree;
  let merkleRoot: string;

  beforeEach(async function () {
    [owner, user1] = await ethers.getSigners();

    // Tạo Merkle Tree
    const whitelist = [
      { address: user1.address, amount: "1000" }
    ];
    const leaves = whitelist.map(item => keccak256(ethers.getAddress(item.address)));
    tree = new MerkleTree(leaves, keccak256, { sortPairs: true });
    merkleRoot = tree.getHexRoot();

    // Deploy MyToken
    const MyToken = await ethers.getContractFactory("MyToken");
    token = await MyToken.deploy("Test Token", "TEST", owner.address);

    // Deploy AirDrop với Proxy
    const AirDrop = await ethers.getContractFactory("AirDrop");
    airdrop = await upgrades.deployProxy(
      AirDrop,
      [
        await token.getAddress(),
        merkleRoot,
        ethers.parseEther("10000"),
        owner.address
      ],
      { kind: "uups" }
    );

    await token.grantRole(await token.MINTER_ROLE(), await airdrop.getAddress());
  });

  it("should deploy with correct proxy pattern", async function () {
    // Kiểm tra proxy address tồn tại
    const proxyAddress = await airdrop.getAddress();
    expect(proxyAddress).to.be.properAddress;

    // Kiểm tra implementation address
    const implementationAddress = await upgrades.erc1967.getImplementationAddress(proxyAddress);
    expect(implementationAddress).to.be.properAddress;
    console.log("🔧 Implementation address:", implementationAddress);

    // Kiểm tra đây là UUPS proxy
    const adminAddress = await upgrades.erc1967.getAdminAddress(proxyAddress);
    expect(adminAddress).to.equal(ethers.ZeroAddress); // UUPS không có admin contract
  });

  it("should preserve state after deployment", async function () {
    // Kiểm tra state variables được set đúng
    expect(await airdrop.merkleRoot()).to.equal(merkleRoot);
    expect(await airdrop.maxTokenPerWallet()).to.equal(ethers.parseEther("10000"));
    expect(await airdrop.token()).to.equal(await token.getAddress());

    // Kiểm tra access control
    expect(await airdrop.hasRole(await airdrop.ADMIN_ROLE(), owner.address)).to.be.true;
  });

  it("should allow claiming through proxy", async function () {
    const leaf = keccak256(ethers.getAddress(user1.address));
    const proof = tree.getHexProof(leaf);

    await expect(airdrop.connect(user1).claim(proof, ethers.parseEther("1000")))
      .to.emit(airdrop, "AirdropClaimed")
      .withArgs(user1.address, ethers.parseEther("1000"));

    // Kiểm tra state được update
    expect(await airdrop.claimed(user1.address)).to.equal(ethers.parseEther("1000"));
    expect(await token.balanceOf(user1.address)).to.equal(ethers.parseEther("1000"));
  });
});