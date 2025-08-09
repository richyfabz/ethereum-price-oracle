const EthPriceOracle = artifacts.require("EthPriceOracle");
const CallerContract = artifacts.require("CallerContract");

module.exports = function (deployer, network, accounts) {
    const owner = accounts[0];

    deployer.deploy(EthPriceOracle, owner)
        .then(() => EthPriceOracle.deployed())
        .then(oracleInstance => {
            console.log("EthPriceOracle deployed at:", oracleInstance.address);
            return deployer.deploy(CallerContract);
        })
        .then(() => CallerContract.deployed())
        .then(callerInstance => {
            console.log("CallerContract deployed at:", callerInstance.address);
            return callerInstance.setOracleInstanceAddress(EthPriceOracle.address);
        })
        .then(() => {
            console.log("Contracts connected successfully!");
        });
};