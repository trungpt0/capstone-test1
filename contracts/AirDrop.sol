// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.28;

import "@openzeppelin/contracts/utils/cryptography/MerkleProof.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "./MyToken.sol";

contract AirDrop {
    bytes32 public merkleRoot;
    uint256 public maxTokenPerWallet;
    MyToken public token;

    mapping(address => uint256) public claimed;

    constructor(address tokenAddress, bytes32 root, uint256 maxAmount) {
        token = MyToken(tokenAddress);
        merkleRoot = root;
        maxTokenPerWallet = maxAmount;
    }

    function claim(bytes32[] calldata proof, uint256 amount) external {
        require(amount + claimed[msg.sender] <= maxTokenPerWallet, "Exceed limit");

        bytes32 leaf = keccak256(abi.encodePacked(msg.sender));
        require(MerkleProof.verify(proof, merkleRoot, leaf), "Invalid proof");

        claimed[msg.sender] += amount;
        token.mint(msg.sender, amount * 10 ** 18);
    }
}