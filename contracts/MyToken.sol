// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/access/AccessControl.sol";

contract MyToken is ERC20, AccessControl {
    // Định nghĩa role (vai trò) MINTER_ROLE để quản lý quyền mint/burn token
    bytes32 public constant MINTER_ROLE = keccak256("MINTER_ROLE");

    constructor(string memory name, string memory symbol, address admin) ERC20(name, symbol) {
        // Cấp quyền DEFAULT_ADMIN_ROLE cho admin
        _grantRole(DEFAULT_ADMIN_ROLE, admin);
        // Cấp quyền MINTER_ROLE cho admin
        _grantRole(MINTER_ROLE, admin);
    }

    // Hàm mint token - chỉ được gọi bởi tài khoản có MINTER_ROLE
    function mint(address to, uint256 amount) external onlyRole(MINTER_ROLE) {
        _mint(to, amount);
    }

    // Hàm burn token - chỉ được gọi bởi tài khoản có MINTER_ROLE  
    function burn(address from, uint256 amount) external onlyRole(MINTER_ROLE) {
        _burn(from, amount);
    }
}