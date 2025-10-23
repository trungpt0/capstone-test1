# 🌐 Capstone Token Airdrop

**Dự án ERC-20 nâng cao** — xây dựng hệ thống **phân phối token (AirDrop)** an toàn, tiết kiệm gas và có khả năng **nâng cấp logic thông qua UUPS Proxy**, sử dụng **OpenZeppelin** và **Merkle Proof**.

---

## 🎯 Mục tiêu dự án

- Tạo **token ERC-20 chuẩn** có các hàm cơ bản: `mint`, `burn`, `approve`.
- Chỉ những địa chỉ trong **Whitelist** mới được nhận token.
- Mỗi địa chỉ được claim **giới hạn số lượng token (ví dụ: 3 token)**.
- Sử dụng **Merkle Proof** để xác minh whitelist, giúp tiết kiệm gas và bảo mật hơn.
- Hỗ trợ **Upgradeable Proxy (UUPS)** để cập nhật logic AirDrop trong tương lai mà không mất dữ liệu.

---

## 🧩 Cấu trúc thư mục

```
project/
├── contracts/
│   ├── MyToken.sol              # ERC-20 token contract
│   └── AirDrop.sol              # AirDrop logic với Merkle Proof
├── scripts/
│   ├── deploy.ts                # Script triển khai contract
│   ├── verify-contracts.ts      # Script xác minh contract trên Etherscan
│   ├── test-proxy-upgrade.ts    # Script kiểm thử nâng cấp proxy
│   └── generateMerkle.ts        # Sinh Merkle Root & Proofs từ whitelist
├── whitelist.json               # Danh sách người nhận token
├── hardhat.config.ts            # Cấu hình môi trường Hardhat
├── .env                         # Chứa private key và RPC URL
└── README.md
```

---

## 🚀 Quy trình triển khai

### **1️⃣ Chuẩn bị danh sách Whitelist (`whitelist.json`)**

Tạo danh sách địa chỉ ví được phép nhận token:

```json
[
  { "address": "0x1111111111111111111111111111111111111111", "amount": "10" },
  { "address": "0x2222222222222222222222222222222222222222", "amount": "20" },
  { "address": "0x3333333333333333333333333333333333333333", "amount": "30" }
]
```

---

### **2️⃣ Sinh Merkle Root và Merkle Proofs**

Từ `whitelist.json`, chạy script để tạo **Merkle Tree**.
Merkle Root và Proofs sẽ được lưu vào 2 file: `merkleRoot.json` và `merkleProofs.json`.

```bash
npx ts-node scripts/generateMerkle.ts
```

---

### **3️⃣ Viết contract MyToken.sol**

- Kế thừa từ `ERC20` và `AccessControl` của OpenZeppelin.
- Chỉ những tài khoản có `MINTER_ROLE` mới có thể `mint` hoặc `burn`.
- Token sẽ được sử dụng làm phần thưởng trong AirDrop.

---

### **4️⃣ Viết contract AirDrop.sol**

- Kiểm tra người dùng có trong whitelist bằng **Merkle Proof**.
- Giới hạn số token mỗi địa chỉ có thể claim (`maxTokenPerWallet`).
- Gọi `mint()` của `MyToken` để gửi token đến ví người dùng hợp lệ.
- Hỗ trợ **UUPS Proxy** để nâng cấp logic trong tương lai.

---

### **5️⃣ Cấu hình Hardhat (`hardhat.config.ts`)**

File này giúp định nghĩa toàn bộ môi trường làm việc của Hardhat:
- **Compiler** Solidity 0.8.28, bật optimizer.
- **Network**: Sepolia Testnet (RPC, Private Key, Chain ID).
- **Etherscan**: API Key để verify contract tự động.

---

### **6️⃣ Cấu hình môi trường (.env)**

Tạo file `.env` trong thư mục gốc để lưu thông tin cá nhân:

```
SEPOLIA_RPC_URL=<đường dẫn RPC từ Infura hoặc Alchemy>
PRIVATE_KEY=<private key ví Metamask>
ETHERSCAN_API_KEY=<api key từ Etherscan>
```

> 🔒 **Lưu ý:** Không commit file `.env` lên GitHub.

---

### **7️⃣ Triển khai contract**

Chạy lệnh deploy lên mạng Sepolia:

```bash
npx hardhat run scripts/deploy.ts --network sepolia
```

Sau khi deploy thành công, thông tin địa chỉ contract sẽ được lưu trong `deployment-sepolia.json`.

---

### **8️⃣ Xác minh contract trên Etherscan**

Dùng script `verify-contracts.ts` để verify tự động:

```bash
npx hardhat run scripts/verify-contracts.ts --network sepolia
```

Script này sẽ:
- Lấy thông tin từ `deployment-sepolia.json`.
- Gửi yêu cầu xác minh `MyToken` và `AirDrop` lên Etherscan.
- In ra liên kết xác minh (token, airdrop, implementation).

---

### **9️⃣ Kiểm thử nâng cấp Proxy**

Kiểm tra khả năng nâng cấp contract thông qua script:

```bash
npx hardhat run scripts/test-proxy-upgrade.ts --network sepolia
```

Script này sẽ:
- Xác nhận thông tin Proxy (implementation, admin).
- Kiểm tra khả năng upgrade sang AirDropV2 (nếu có).
- Kiểm thử quá trình claim token từ whitelist.

---