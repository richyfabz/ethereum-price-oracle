# 🔮 Ethereum Price Oracle System

A decentralized oracle system built with Solidity and Truffle that provides real-time ETH price data to smart contracts on the Ethereum blockchain.

## 📋 Table of Contents

- [Overview](#overview)
- [Architecture](#architecture)
- [Project Structure](#project-structure)
- [Smart Contracts](#smart-contracts)
- [Getting Started](#getting-started)
- [Deployment](#deployment)
- [Usage](#usage)
- [Scripts](#scripts)
- [Testing](#testing)
- [Troubleshooting](#troubleshooting)
- [Contributing](#contributing)

## 🌟 Overview

This project implements a **decentralized oracle system** that allows smart contracts to request and receive real-time Ethereum price data. The system consists of multiple smart contracts working together to provide reliable price feeds.

### Key Features

- **Decentralized Oracle Network**: Support for multiple oracle providers
- **Price Aggregation**: Combines multiple price sources for accuracy
- **Secure Callback System**: Safe price data delivery to requesting contracts
- **Access Control**: Owner-based permissions for oracle management
- **Event-Driven Architecture**: Real-time updates through blockchain events

## 🏗️ Architecture

The system follows a **request-response pattern**:

1. **Caller Contract** requests ETH price from Oracle
2. **Oracle Contract** generates unique request ID and emits event
3. **Off-chain Oracle Node** detects event and fetches price data
4. **Oracle Node** submits price back to Oracle Contract
5. **Oracle Contract** validates and forwards price to Caller Contract

```
┌─────────────────┐    Request    ┌─────────────────┐
│  Caller         │─────────────→│  Oracle         │
│  Contract       │               │  Contract       │
└─────────────────┘               └─────────────────┘
         ↑                                 │
         │ Callback                       │ Event
         │                                ↓
         │                        ┌─────────────────┐
         └────────────────────────│  Off-chain      │
                                  │  Oracle Node    │
                                  └─────────────────┘
```

## 📁 Project Structure

```
EthPriceOracle/
├── contracts/
│   ├── CallerContract.sol           # Contract that requests price data
│   ├── CallerContractInterface.sol  # Interface for callback functionality
│   ├── EthPriceOracle.sol          # Single oracle implementation
│   ├── EthPriceOracleInterface.sol # Oracle interface definition
│   └── MultiOracleEthPrice.sol     # Multi-oracle implementation
├── migrations/
│   ├── 1_initial_migration.js      # Truffle initial migration
│   ├── 2_deploy_oracle.js          # Oracle contract deployment
│   └── 3_deploy_caller.js          # Caller contract deployment
├── Scripts/
│   ├── deploy-script.js            # Automated deployment script
│   └── interaction-script.js       # Contract interaction examples
├── test/
│   ├── EthPriceOracle.js          # Oracle contract tests
│   └── SimpleTests.js             # Basic functionality tests
├── build/                          # Compiled contract artifacts
├── node_modules/                   # Dependencies
├── package.json                    # Project configuration
├── truffle-config.js              # Truffle configuration
└── README.md                       # This file
```

## 📜 Smart Contracts

### 1. **EthPriceOracle.sol**
The core oracle contract that manages price requests and responses.

**Key Functions:**
- `getLatestEthPrice()`: Creates new price request
- `setLatestEthPrice()`: Oracle submits price data
- `addOracle()`: Add authorized oracle (owner only)
- `removeOracle()`: Remove oracle (owner only)

**Events:**
- `GetLatestEthPriceEvent`: Emitted when price is requested
- `SetLatestEthPriceEvent`: Emitted when price is updated

### 2. **CallerContract.sol**
Example contract that demonstrates how to request and receive price data.

**Key Functions:**
- `updateEthPrice()`: Request current ETH price
- `callback()`: Receive price data from oracle
- `setOracleInstanceAddress()`: Set oracle contract address

**Access Control:**
- `onlyOwner`: Owner-only functions
- `onlyOracle`: Oracle-only functions

### 3. **MultiOracleEthPrice.sol**
Advanced oracle implementation supporting multiple oracle providers with consensus mechanisms.

**Features:**
- **Multiple Oracles**: Support for several oracle providers
- **Threshold Consensus**: Requires minimum number of responses
- **Price Aggregation**: Averages multiple price submissions
- **Role-based Access**: Separate owner and oracle roles

### 4. **Interface Contracts**
- `EthPriceOracleInterface.sol`: Defines oracle contract interface
- `CallerContractInterface.sol`: Defines callback interface for price consumers

## 🚀 Getting Started

### Prerequisites

- **Node.js** (v14 or higher)
- **npm** or **yarn**
- **Truffle Framework**
- **Ganache** (optional, for local development)

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd EthPriceOracle
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Install Truffle globally**
   ```bash
   npm install -g truffle
   ```

4. **Compile contracts**
   ```bash
   truffle compile
   ```

## 🚀 Deployment

### Local Development

1. **Start local blockchain**
   ```bash
   truffle develop
   ```
   Or use Ganache:
   ```bash
   ganache-cli
   ```

2. **Deploy contracts using migrations**
   ```bash
   truffle migrate --network development
   ```

3. **Or use automated deployment script**
   ```bash
   truffle exec Scripts/deploy-script.js
   ```

### Testnet/Mainnet Deployment

1. **Configure network in `truffle-config.js`**
2. **Set up environment variables for private keys**
3. **Deploy to network**
   ```bash
   truffle migrate --network ropsten
   ```

## 🎮 Usage

### Basic Price Request Flow

1. **Deploy the contracts**
2. **Add oracle to the system**
   ```javascript
   await oracleContract.addOracle(oracleAddress, {from: owner});
   ```

3. **Request price update**
   ```javascript
   await callerContract.updateEthPrice({from: user});
   ```

4. **Oracle responds with price**
   ```javascript
   await oracleContract.setLatestEthPrice(price, callerAddress, requestId, {from: oracle});
   ```

### Integration Example

```solidity
contract MyDeFiContract {
    CallerContract public priceOracle;
    
    constructor(address _oracleAddress) public {
        priceOracle = CallerContract(_oracleAddress);
    }
    
    function getETHPrice() public {
        priceOracle.updateEthPrice();
        // Price will be available after oracle response
    }
}
```

## 🛠️ Scripts

### deploy-script.js
Automated deployment script that:
- Deploys both Oracle and Caller contracts
- Sets up contract connections
- Provides deployment summary
- Handles error cases gracefully

**Usage:**
```bash
truffle exec Scripts/deploy-script.js
```

### interaction-script.js
Demonstration script that:
- Connects to deployed contracts
- Sets up oracle system
- Simulates complete price request cycle
- Shows contract interaction examples

**Usage:**
```bash
truffle exec Scripts/interaction-script.js
```

## 🧪 Testing

Run the test suite:
```bash
truffle test
```

Run specific test file:
```bash
truffle test test/EthPriceOracle.js
```

### Test Coverage

- **Contract deployment**
- **Oracle management (add/remove)**
- **Price request flow**
- **Access control**
- **Event emissions**
- **Error handling**

## 🔧 Configuration

### Truffle Configuration

Edit `truffle-config.js` to configure:
- **Networks**: Local, testnet, mainnet settings
- **Compilers**: Solidity compiler versions
- **Plugins**: Additional Truffle plugins

### Environment Variables

Create `.env` file for sensitive data:
```
MNEMONIC="your twelve word mnemonic here"
INFURA_KEY="your infura project key"
ETHERSCAN_API_KEY="your etherscan api key"
```

## 🐛 Troubleshooting

### Common Issues

1. **"Truffle command not found"**
   ```bash
   npm install -g truffle
   # or use npx
   npx truffle compile
   ```

2. **"Network connection failed"**
   - Ensure Ganache is running on correct port
   - Check network configuration in truffle-config.js
   - Verify blockchain is accessible

3. **"Contract compilation failed"**
   - Check Solidity syntax
   - Verify import paths
   - Ensure compatible compiler version

4. **"Insufficient gas"**
   - Increase gas limit in transaction
   - Check gas price settings
   - Ensure account has enough ETH

5. **"µWS compatibility warning"**
   ```bash
   npm rebuild
   # or
   rm -rf node_modules && npm install
   ```

### Debug Mode

Enable verbose logging:
```bash
truffle migrate --verbose-rpc
truffle test --verbose-rpc
```

## 📊 Gas Costs

Estimated gas costs for main operations:
- **Oracle Deployment**: ~800,000 gas
- **Caller Deployment**: ~600,000 gas
- **Price Request**: ~50,000 gas
- **Oracle Response**: ~80,000 gas
- **Add Oracle**: ~45,000 gas

## 🔒 Security Considerations

1. **Access Control**: Only authorized oracles can submit price data
2. **Request Validation**: All price requests are validated before processing
3. **Reentrancy Protection**: Callbacks include proper access controls
4. **Integer Overflow**: Using SafeMath for mathematical operations
5. **Front-running Protection**: Request IDs prevent manipulation

## 📈 Future Enhancements

- [ ] Price deviation checks
- [ ] Time-based price expiry
- [ ] Multi-asset support (BTC, other tokens)
- [ ] Chainlink integration
- [ ] Oracle reputation system
- [ ] Automated price feeds
- [ ] WebSocket support for real-time updates

## 🤝 Contributing

1. Fork the repository
2. Create feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- **OpenZeppelin** for security libraries
- **Truffle Suite** for development framework
- **Ethereum Community** for documentation and support

## 📞 Support

For questions and support:
- Create an issue in this repository
- Join our Discord community
- Check the [Truffle documentation](https://trufflesuite.com/docs/)

---

**⚠️ Disclaimer**: This is educational software. Use at your own risk in production environments. Always audit smart contracts before mainnet deployment.