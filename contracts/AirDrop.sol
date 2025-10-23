// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.28;

import "@openzeppelin/contracts/utils/cryptography/MerkleProof.sol";
import "@openzeppelin/contracts-upgradeable/access/AccessControlUpgradeable.sol";
import "@openzeppelin/contracts-upgradeable/proxy/utils/Initializable.sol";
import "@openzeppelin/contracts-upgradeable/proxy/utils/UUPSUpgradeable.sol";
import "./MyToken.sol";

contract AirDrop is Initializable, AccessControlUpgradeable, UUPSUpgradeable {
    bytes32 public constant ADMIN_ROLE = DEFAULT_ADMIN_ROLE;

    bytes32 public merkleRoot;
    uint256 public maxTokenPerWallet;
    MyToken public token;

    mapping(address => uint256) public claimed;

    event MerkleRootUpdated(bytes32 newRoot);
    event AirdropClaimed(address indexed user, uint256 amount);

    /// @custom:oz-upgrades-unsafe-allow constructor
    constructor() {
        _disableInitializers(); // QUAN TRỌNG: Vô hiệu hóa constructor cho proxy
    }

    function initialize(
        address tokenAddress, 
        bytes32 root, 
        uint256 maxAmount, 
        address admin
    ) public initializer {
        __AccessControl_init();
        __UUPSUpgradeable_init();

        // Khởi tạo state variables thay vì dùng constructor
        token = MyToken(tokenAddress);
        merkleRoot = root;
        maxTokenPerWallet = maxAmount;
        
        _grantRole(ADMIN_ROLE, admin);
    }

    function _authorizeUpgrade(address newImplementation) internal override onlyRole(ADMIN_ROLE) {}

    function setMerkleRoot(bytes32 newRoot) external onlyRole(ADMIN_ROLE) {
        merkleRoot = newRoot;
        emit MerkleRootUpdated(newRoot);
    }

    function claim(bytes32[] calldata proof, uint256 amount) external {
        require(amount + claimed[msg.sender] <= maxTokenPerWallet, "Exceed limit");

        bytes32 leaf = keccak256(abi.encodePacked(msg.sender));
        require(MerkleProof.verify(proof, merkleRoot, leaf), "Invalid proof");

        claimed[msg.sender] += amount;
        token.mint(msg.sender, amount * 10 ** 18);

        emit AirdropClaimed(msg.sender, amount);
    }

    // Thêm hàm để update maxTokenPerWallet
    function setMaxTokenPerWallet(uint256 newMax) external onlyRole(ADMIN_ROLE) {
        maxTokenPerWallet = newMax;
    }
}