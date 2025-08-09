const CallerContract = artifacts.require("CallerContract");
const EthPriceOracle = artifacts.require("EthPriceOracle");

module.exports = function (deployer) {
    deployer.deploy(CallerContract).then(() => {
        // You can link them here if needed
    });
};