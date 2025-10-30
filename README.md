# FHEVM Message Board dApp

A decentralized encrypted message board built on Ethereum using Zama's FHEVM (Fully Homomorphic Encryption Virtual Machine). This project demonstrates end-to-end encrypted messaging on-chain with user-controlled access permissions.

## 🔐 Overview

FHEVM Message Board allows users to post messages that are fully encrypted on-chain using homomorphic encryption. Only authorized users can decrypt and read messages, while all encrypted data remains publicly verifiable on the blockchain.

### Key Features

- 🔒 **End-to-End Encryption**: Messages are encrypted using FHEVM before being stored on-chain
- 👥 **Access Control**: Authors can grant/revoke access to their messages
- 🔓 **User-Controlled Decryption**: Only authorized users can decrypt and read messages
- 🌐 **Multi-Network Support**: Works on localhost (Hardhat) and Sepolia testnet
- 📱 **Modern UI**: Beautiful, responsive React interface with wallet integration

## 🏗️ Architecture

```
zama_msg_board_0005/
├── fhevm-hardhat-template/      # Smart contracts & deployment
│   ├── contracts/                # Solidity contracts (FHEVM-enabled)
│   ├── deploy/                   # Deployment scripts
│   ├── test/                     # Contract tests
│   └── tasks/                    # Hardhat custom tasks
├── messageboard-frontend/        # Next.js frontend
│   ├── app/                      # Next.js App Router
│   ├── components/               # React components
│   ├── fhevm/                    # FHEVM integration layer
│   ├── hooks/                    # Custom React hooks
│   └── scripts/                  # Build scripts
└── frontend/                     # Reference frontend (read-only)
```

## 🚀 Getting Started

### Prerequisites

- Node.js 18+ and npm
- A MetaMask or compatible EIP-6963 wallet
- For Sepolia deployment: testnet ETH in your wallet

### Installation

1. **Clone the repository**
```bash
git clone <repo-url>
cd zama_msg_board_0005
```

2. **Install dependencies**

Backend (Smart Contracts):
```bash
cd fhevm-hardhat-template
npm install
```

Frontend:
```bash
cd messageboard-frontend
npm install
```

### Local Development

1. **Start Hardhat local node** (Terminal 1)
```bash
cd fhevm-hardhat-template
npx hardhat node
```

2. **Deploy contracts** (Terminal 2)
```bash
cd fhevm-hardhat-template
npx hardhat deploy --network localhost
```

3. **Start frontend** (Terminal 3)
```bash
cd messageboard-frontend
npm run dev:mock
```

4. **Open in browser**
   - Navigate to `http://localhost:3000`
   - Connect your wallet (MetaMask connected to Localhost:8545)

### Sepolia Deployment

1. **Configure environment variables**

Create `fhevm-hardhat-template/.env`:
```bash
MNEMONIC="your wallet mnemonic"
INFURA_API_KEY="your_infura_api_key"
```

Or set up using Hardhat vars:
```bash
cd fhevm-hardhat-template
npx hardhat vars setup
```

2. **Deploy to Sepolia**
```bash
cd fhevm-hardhat-template
npx hardhat deploy --network sepolia
```

3. **Start frontend for Sepolia**
```bash
cd messageboard-frontend
npm run dev
```

## 📁 Project Structure

### Smart Contracts

| Contract | Description | Gas Used |
|----------|-------------|----------|
| `MessageBoard.sol` | Full-featured encrypted message board | ~1.2M |
| `MessageBoardAdvanced.sol` | Segmented content (8 segments) | ~797K |
| `MessageBoardMedium.sol` | With access control | ~685K |
| `MessageBoardBasic.sol` | Single-segment encrypted messages | ~582K |
| `MessageBoardSimple.sol` | Minimal counter-based board | ~556K |
| `MessageBoardMinimal.sol` | Ultra-minimal implementation | ~556K |

**Deployed on Sepolia**: `0xf0fc44EdcFA2eD45E855f679c264f1D208135fcA`

### Frontend Features

- **Wallet Integration**: EIP-6963 provider detection
- **Dual-Mode Operation**: 
  - Localhost: Uses `@fhevm/mock-utils` for development
  - Sepolia: Uses `@zama-fhe/relayer-sdk` for production
- **FHEVM Integration**: Encryption/decryption with public key management
- **Access Control**: UI for granting/revoking message access
- **Real-time Updates**: Automatic state synchronization

## 🔧 Development Scripts

### Backend

```bash
# Compile contracts
npx hardhat compile

# Run tests
npx hardhat test

# Deploy to localhost
npx hardhat deploy --network localhost

# Deploy to Sepolia
npx hardhat deploy --network sepolia

# Run custom tasks
npx hardhat accounts
npx hardhat messageBoard:posts
```

### Frontend

```bash
# Development (localhost with mock)
npm run dev:mock

# Development (Sepolia with relayer)
npm run dev

# Build for production
npm run build

# Generate ABI files
node scripts/genabi.mjs
```

## 🧪 Testing

### Contract Tests

```bash
cd fhevm-hardhat-template
npx hardhat test
```

Tests include:
- Message posting and retrieval
- Access control permissions
- Segment handling
- Multi-user scenarios

### Frontend Tests

```bash
cd messageboard-frontend
npm test
```

## 📖 FHEVM Concepts

### Encryption Flow

1. **User Input**: Plain text message
2. **Encryption**: Frontend uses FHEVM SDK to encrypt data
3. **On-Chain Storage**: Encrypted segments stored as `euint64[]`
4. **Access Control**: Author grants decryption permission using `FHE.allow()`
5. **Decryption**: Authorized user decrypts using their private key

### Key Functions

```solidity
// Post encrypted message
function postMessage(externalEuint64[] calldata encryptedSegments, ...)

// Grant access to message
function grantAccess(uint256 messageId, address user)

// Get encrypted message (requires permission)
function getMessage(uint256 messageId) returns (euint64[] memory)
```

## 🌐 Network Configuration

### Localhost (Development)

- Chain ID: 31337
- RPC: http://localhost:8545
- FHEVM Mode: Mock
- Gas Limit: 30M

### Sepolia (Testnet)

- Chain ID: 11155111
- RPC: Infura
- FHEVM Mode: Relayer
- Gas Limit: 15M

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📝 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🙏 Acknowledgments

- [Zama](https://zama.ai) for FHEVM technology
- [FHEVM](https://github.com/zama-ai/fhevm) for the homomorphic encryption infrastructure
- [Hardhat](https://hardhat.org) for the development environment
- [Next.js](https://nextjs.org) for the frontend framework

## 📞 Contact

- **GitHub**: [WinfredPeg129](https://github.com/WinfredPeg129)
- **Email**: calerdezan@gmail.com

## 🔗 Links

- [Deployed Contract on Sepolia](https://sepolia.etherscan.io/address/0xf0fc44EdcFA2eD45E855f679c264f1D208135fcA)
- [Zama Documentation](https://docs.zama.ai)
- [FHEVM GitHub](https://github.com/zama-ai/fhevm)

---

Built with ❤️ using FHEVM
