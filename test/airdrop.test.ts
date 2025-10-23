import { expect } from "chai";
import { ethers } from "hardhat";
import keccak256 from "keccak256";
import { MerkleTree } from "merkletreejs";

describe("AirDrop Contract", function () {
    let token: any;
    let airdrop: any;
    let owner: any;
    let user1: any;
    let user2: any;
    let tree: MerkleTree;
    let merkleRoot: string;

    before(async function () {
        [owner, user1, user2] = await ethers.getSigners();

        // Whitelist
        const whitelist = [owner.address, user1.address];
        const leaves = whitelist.map(addr => keccak256(addr.toLowerCase()));
        tree = new MerkleTree(leaves, keccak256, { sortPairs: true });
        merkleRoot = tree.getHexRoot();

        // Deploy MyToken
        const MyToken = await ethers.getContractFactory("MyToken");
        token = await MyToken.deploy("CapstoneToken", "CPT");
        await token.waitForDeployment();

        // Deploy AirDrop
        const AirDrop = await ethers.getContractFactory("AirDrop");
        airdrop = await AirDrop.deploy(await token.getAddress(), merkleRoot, 3);
        await airdrop.waitForDeployment();

        const MINTER_ROLE = ethers.id("MINTER_ROLE");
        await token.grantRole(MINTER_ROLE, await airdrop.getAddress());
    });

    it("should allow user to claim tokens using valid proof", async function () {
        const leaf = keccak256(user1.address.toLowerCase());
        const proof = tree.getHexProof(leaf);

        await airdrop.connect(user1).claim(proof, 2);

        const balance = await token.balanceOf(user1.address);
        expect(balance).to.equal(ethers.parseEther("2"));
    });

    it("should reject invalid proof", async function () {
        const fakeProof: string[] = [];
        await expect(
            airdrop.connect(user2).claim(fakeProof, 1)
        ).to.be.revertedWith("Invalid Merkle Proof");
    });

    it("should allow burn tokens", async function (){
        await token.connect(user1).burn(ethers.parseEther("1"));
        const balance = await token.balanceOf(user1.address);
        expect(balance).to.equal(ethers.parseEther("1"));
    });
});