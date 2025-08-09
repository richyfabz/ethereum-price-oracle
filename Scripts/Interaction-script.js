// interaction-script.js
// Script to interact with deployed EthPriceOracle and CallerContract

const EthPriceOracle = artifacts.require("EthPriceOracle");
const CallerContract = artifacts.require("CallerContract");

module.exports = async function (callback) {
    try {
        console.log("🔄 Starting interaction script...");

        // Load deployment info
        const fs = require('fs');
        let deploymentInfo;

        try {
            deploymentInfo = JSON.parse(fs.readFileSync('./deployment-info.json', 'utf8'));
            console.log("📄 Loaded deployment info from file");
        } catch (error) {
            console.log("⚠️  No deployment-info.json found, using latest deployed contracts");
            deploymentInfo = null;
        }

        // Get contract instances
        let oracleInstance, callerInstance;

        if (deploymentInfo) {
            oracleInstance = await EthPriceOracle.at(deploymentInfo.contracts.EthPriceOracle);
            callerInstance = await CallerContract.at(deploymentInfo.contracts.CallerContract);
        } else {
            oracleInstance = await EthPriceOracle.deployed();
            callerInstance = await CallerContract.deployed();
        }

        console.log(`🔗 Oracle contract: ${oracleInstance.address}`);
        console.log(`🔗 Caller contract: ${callerInstance.address}`);

        // Get accounts
        const accounts = await web3.eth.getAccounts();
        const owner = accounts[0];
        const oracle1 = accounts[1] || accounts[0]; // Use second account as oracle, fallback to first
        const user = accounts[2] || accounts[0];    // Use third account as user, fallback to first

        console.log(`\n👤 Owner: ${owner}`);
        console.log(`🔮 Oracle: ${oracle1}`);
        console.log(`👨‍💻 User: ${user}`);

        // Add oracle to the system
        console.log("\n🔮 Adding oracle to the system...");
        try {
            await oracleInstance.addOracle(oracle1, { from: owner });
            console.log("✅ Oracle added successfully");
        } catch (error) {
            if (error.message.includes("Already an oracle")) {
                console.log("ℹ️  Oracle already exists");
            } else {
                throw error;
            }
        }

        // Set threshold (for multi-oracle systems)
        console.log("\n⚙️  Setting threshold...");
        try {
            await oracleInstance.setThreshold(1, { from: owner }); // Set to 1 for single oracle
            console.log("✅ Threshold set to 1");
        } catch (error) {
            console.log("ℹ️  Threshold setting not available (single oracle system)");
        }

        // Request ETH price
        console.log("\n💰 Requesting ETH price update...");
        const requestTx = await callerInstance.updateEthPrice({ from: user });

        // Extract request ID from event logs
        const requestEvent = requestTx.logs.find(log => log.event === 'ReceivedNewRequestIdEvent');
        const requestId = requestEvent.args.id;

        console.log(`📋 Price request sent with ID: ${requestId.toString()}`);

        // Simulate oracle response with a mock ETH price
        const mockEthPrice = web3.utils.toWei('2500', 'ether'); // $2500 in wei
        console.log(`\n🔮 Oracle responding with ETH price: $2500`);

        await oracleInstance.setLatestEthPrice(
            mockEthPrice,
            callerInstance.address,
            requestId,
            { from: oracle1 }
        );

        console.log("✅ Oracle response submitted");

        // Check the updated price in caller contract
        console.log("\n📊 Checking updated price...");
        const updatedPrice = await callerInstance.ethPrice();
        const priceInEth = web3.utils.fromWei(updatedPrice.toString(), 'ether');

        console.log(`💲 Current ETH price in contract: $${priceInEth}`);

        // Demonstrate additional functionalities
        console.log("\n🔍 Additional Contract Information:");
        console.log("=".repeat(40));

        // Check if oracle exists (for multi-oracle contracts)
        try {
            const oracleExists = await oracleInstance.oracles(oracle1);
            console.log(`🔮 Oracle ${oracle1} exists: ${oracleExists}`);
        } catch (error) {
            console.log("ℹ️  Oracle existence check not available");
        }

        // Get contract balances
        const oracleBalance = await web3.eth.getBalance(oracleInstance.address);
        const callerBalance = await web3.eth.getBalance(callerInstance.address);

        console.log(`💰 Oracle contract balance: ${web3.utils.fromWei(oracleBalance, 'ether')} ETH`);
        console.log(`💰 Caller contract balance: ${web3.utils.fromWei(callerBalance, 'ether')} ETH`);

        console.log("\n🎉 Interaction script completed successfully!");

        callback();

    } catch (error) {
        console.error("❌ Interaction failed:", error);
        callback(error);
    }
};