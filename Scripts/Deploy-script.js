// deploy-script.js
// Simple script to deploy your oracle contracts

const EthPriceOracle = artifacts.require("EthPriceOracle");
const CallerContract = artifacts.require("CallerContract");

module.exports = async function (callback) {
    try {
        console.log("Starting deployment...");

        // Step 1: Get the account that will deploy contracts
        const accounts = await web3.eth.getAccounts();
        const deployer = accounts[0]; // First account from your wallet

        console.log("Deploying from account:", deployer);

        // Step 2: Deploy EthPriceOracle contract first
        console.log("Deploying EthPriceOracle...");
        const oracleContract = await EthPriceOracle.new(deployer); // deployer is also the owner
        console.log("EthPriceOracle deployed at:", oracleContract.address);

        // Step 3: Deploy CallerContract
        console.log("Deploying CallerContract...");
        const callerContract = await CallerContract.new();
        console.log("CallerContract deployed at:", callerContract.address);

        // Step 4: Connect the contracts together
        console.log("Connecting contracts...");
        await callerContract.setOracleInstanceAddress(oracleContract.address);
        console.log("Contracts connected!");

        // Step 5: Show summary
        console.log("\n=== DEPLOYMENT COMPLETE ===");
        console.log("EthPriceOracle address:", oracleContract.address);
        console.log("CallerContract address:", callerContract.address);

        callback(); // Tell Truffle we're done

    } catch (error) {
        console.error("Deployment failed:", error);
        callback(error);
    }
};