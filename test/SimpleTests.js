// test/SimpleTests.js
const EthPriceOracle = artifacts.require("EthPriceOracle");
const CallerContract = artifacts.require("CallerContract");

contract("Simple Oracle Tests", (accounts) => {
    let oracle;
    let caller;

    const owner = accounts[0];
    const oracle1 = accounts[1];
    const oracle2 = accounts[2];

    it("should deploy both contracts", async () => {
        oracle = await EthPriceOracle.new(owner);
        caller = await CallerContract.new();

        assert.isTrue(oracle.address !== '');
        assert.isTrue(caller.address !== '');
        console.log("Oracle deployed at:", oracle.address);
        console.log("Caller deployed at:", caller.address);
    });

    it("should setup oracle system", async () => {
        // Link caller to oracle
        await caller.setOracleInstanceAddress(oracle.address);
        console.log("✅ Caller linked to Oracle");

        // Add oracles
        await oracle.addOracle(oracle1);
        await oracle.addOracle(oracle2);
        console.log("✅ Added two oracles");

        // Set threshold
        await oracle.setThreshold(2);
        console.log("✅ Set threshold to 2");
    });

    it("should handle a complete price request", async () => {
        // Request price
        console.log("📝 Requesting ETH price...");
        await caller.updateEthPrice();

        // Get request ID from events
        const events = await oracle.getPastEvents('GetLatestEthPriceEvent');
        const requestId = events[0].returnValues.id;
        console.log("🆔 Request ID:", requestId);

        // Oracle 1 responds
        console.log("🔮 Oracle 1 responding with price...");
        await oracle.setLatestEthPrice(
            "2450000000000000000", // $2450
            caller.address,
            requestId,
            { from: oracle1 }
        );

        // Oracle 2 responds (should trigger consensus)
        console.log("🔮 Oracle 2 responding with price...");
        await oracle.setLatestEthPrice(
            "2460000000000000000", // $2460
            caller.address,
            requestId,
            { from: oracle2 }
        );

        // Check if price was updated
        const priceEvents = await caller.getPastEvents('PriceUpdatedEvent');

        if (priceEvents.length > 0) {
            const finalPrice = priceEvents[0].returnValues.ethPrice;
            console.log("💰 Final averaged price:", finalPrice.toString());
            console.log("✅ Price request completed successfully!");
        } else {
            console.log("❌ No price update event found");
        }

        assert.isTrue(priceEvents.length > 0, "Price should be updated");
    });
});