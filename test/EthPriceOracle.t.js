// test/EthPriceOracle.test.js
const EthPriceOracle = artifacts.require("EthPriceOracle");
const CallerContract = artifacts.require("CallerContract");
const { expectRevert, expectEvent } = require('@openzeppelin/test-helpers');

contract("EthPriceOracle", (accounts) => {
    let oracleContract;
    let callerContract;

    const owner = accounts[0];
    const oracle1 = accounts[1];
    const oracle2 = accounts[2];
    const oracle3 = accounts[3];
    const user = accounts[4];

    const sampleEthPrice1 = web3.utils.toBN("245075000000000000"); // $2450.75 in wei-like format
    const sampleEthPrice2 = web3.utils.toBN("245125000000000000"); // $2451.25
    const sampleEthPrice3 = web3.utils.toBN("245050000000000000"); // $2450.50

    beforeEach(async () => {
        // Deploy contracts before each test
        oracleContract = await EthPriceOracle.new(owner, { from: owner });
        callerContract = await CallerContract.new({ from: owner });

        // Link caller to oracle
        await callerContract.setOracleInstanceAddress(oracleContract.address, { from: owner });
    });

    describe("Oracle Management", () => {
        it("should allow owner to add oracles", async () => {
            const tx = await oracleContract.addOracle(oracle1, { from: owner });

            expectEvent(tx, 'AddOracleEvent', {
                oracleAddress: oracle1
            });
        });

        it("should prevent non-owners from adding oracles", async () => {
            await expectRevert(
                oracleContract.addOracle(oracle1, { from: user }),
                "Not an owner!"
            );
        });

        it("should prevent adding duplicate oracles", async () => {
            await oracleContract.addOracle(oracle1, { from: owner });

            await expectRevert(
                oracleContract.addOracle(oracle1, { from: owner }),
                "Already an oracle!"
            );
        });

        it("should allow owner to remove oracles", async () => {
            await oracleContract.addOracle(oracle1, { from: owner });
            await oracleContract.addOracle(oracle2, { from: owner });

            const tx = await oracleContract.removeOracle(oracle1, { from: owner });

            expectEvent(tx, 'RemoveOracleEvent', {
                oracleAddress: oracle1
            });
        });

        it("should prevent removing the last oracle", async () => {
            await oracleContract.addOracle(oracle1, { from: owner });

            await expectRevert(
                oracleContract.removeOracle(oracle1, { from: owner }),
                "Do not remove the last oracle!"
            );
        });
    });

    describe("Threshold Management", () => {
        it("should allow owner to set threshold", async () => {
            const tx = await oracleContract.setThreshold(2, { from: owner });

            expectEvent(tx, 'SetThresholdEvent', {
                threshold: "2"
            });
        });

        it("should prevent non-owners from setting threshold", async () => {
            await expectRevert(
                oracleContract.setThreshold(2, { from: user }),
                "Not an owner!"
            );
        });
    });

    describe("Price Request Flow", () => {
        beforeEach(async () => {
            // Setup oracles and threshold
            await oracleContract.addOracle(oracle1, { from: owner });
            await oracleContract.addOracle(oracle2, { from: owner });
            await oracleContract.setThreshold(2, { from: owner });
        });

        it("should generate price request with unique ID", async () => {
            const tx = await callerContract.updateEthPrice({ from: user });

            // Check that GetLatestEthPriceEvent was emitted
            const oracleEvents = await oracleContract.getPastEvents('GetLatestEthPriceEvent');
            assert.equal(oracleEvents.length, 1);
            assert.equal(oracleEvents[0].returnValues.callerAddress, callerContract.address);

            const requestId = oracleEvents[0].returnValues.id;
            assert.isTrue(parseInt(requestId) > 0);
        });

        it("should handle single oracle response (below threshold)", async () => {
            // Request price
            await callerContract.updateEthPrice({ from: user });

            // Get the request ID from events
            const oracleEvents = await oracleContract.getPastEvents('GetLatestEthPriceEvent');
            const requestId = oracleEvents[0].returnValues.id;

            // First oracle responds
            await oracleContract.setLatestEthPrice(
                sampleEthPrice1,
                callerContract.address,
                requestId,
                { from: oracle1 }
            );

            // Should not trigger callback yet (threshold = 2)
            const setEvents = await oracleContract.getPastEvents('SetLatestEthPriceEvent');
            assert.equal(setEvents.length, 0);
        });

        it("should execute consensus when threshold is reached", async () => {
            // Request price
            await callerContract.updateEthPrice({ from: user });

            // Get the request ID from events
            const oracleEvents = await oracleContract.getPastEvents('GetLatestEthPriceEvent');
            const requestId = oracleEvents[0].returnValues.id;

            // Two oracles respond
            await oracleContract.setLatestEthPrice(
                sampleEthPrice1,
                callerContract.address,
                requestId,
                { from: oracle1 }
            );

            const tx = await oracleContract.setLatestEthPrice(
                sampleEthPrice2,
                callerContract.address,
                requestId,
                { from: oracle2 }
            );

            // Should trigger callback with averaged price
            expectEvent(tx, 'SetLatestEthPriceEvent');

            const setEvents = await oracleContract.getPastEvents('SetLatestEthPriceEvent');
            assert.equal(setEvents.length, 1);

            // Calculate expected average
            const expectedAverage = sampleEthPrice1.add(sampleEthPrice2).div(web3.utils.toBN(2));
            assert.equal(setEvents[0].returnValues.ethPrice.toString(), expectedAverage.toString());
        });

        it("should prevent non-oracles from setting prices", async () => {
            // Request price
            await callerContract.updateEthPrice({ from: user });

            const oracleEvents = await oracleContract.getPastEvents('GetLatestEthPriceEvent');
            const requestId = oracleEvents[0].returnValues.id;

            // Non-oracle tries to respond
            await expectRevert(
                oracleContract.setLatestEthPrice(
                    sampleEthPrice1,
                    callerContract.address,
                    requestId,
                    { from: user }
                ),
                "Not an oracle!"
            );
        });

        it("should reject invalid request IDs", async () => {
            const invalidRequestId = 99999;

            await expectRevert(
                oracleContract.setLatestEthPrice(
                    sampleEthPrice1,
                    callerContract.address,
                    invalidRequestId,
                    { from: oracle1 }
                ),
                "This request is not in my pending list."
            );
        });
    });

    describe("Three Oracle Consensus", () => {
        beforeEach(async () => {
            // Setup three oracles
            await oracleContract.addOracle(oracle1, { from: owner });
            await oracleContract.addOracle(oracle2, { from: owner });
            await oracleContract.addOracle(oracle3, { from: owner });
            await oracleContract.setThreshold(3, { from: owner });
        });

        it("should calculate correct average with three oracles", async () => {
            // Request price
            await callerContract.updateEthPrice({ from: user });

            const oracleEvents = await oracleContract.getPastEvents('GetLatestEthPriceEvent');
            const requestId = oracleEvents[0].returnValues.id;

            // Three oracles respond
            await oracleContract.setLatestEthPrice(
                sampleEthPrice1, // 245075000000000000
                callerContract.address,
                requestId,
                { from: oracle1 }
            );

            await oracleContract.setLatestEthPrice(
                sampleEthPrice2, // 245125000000000000
                callerContract.address,
                requestId,
                { from: oracle2 }
            );

            const tx = await oracleContract.setLatestEthPrice(
                sampleEthPrice3, // 245050000000000000
                callerContract.address,
                requestId,
                { from: oracle3 }
            );

            // Should trigger callback
            expectEvent(tx, 'SetLatestEthPriceEvent');

            // Calculate expected average: (245075 + 245125 + 245050) / 3 = 245083.33...
            const sum = sampleEthPrice1.add(sampleEthPrice2).add(sampleEthPrice3);
            const expectedAverage = sum.div(web3.utils.toBN(3));

            const setEvents = await oracleContract.getPastEvents('SetLatestEthPriceEvent');
            assert.equal(setEvents[0].returnValues.ethPrice.toString(), expectedAverage.toString());
        });
    });

    describe("CallerContract Integration", () => {
        beforeEach(async () => {
            await oracleContract.addOracle(oracle1, { from: owner });
            await oracleContract.addOracle(oracle2, { from: owner });
            await oracleContract.setThreshold(2, { from: owner });
        });

        it("should complete full price request cycle", async () => {
            // Request price from caller contract
            const requestTx = await callerContract.updateEthPrice({ from: user });

            // Verify request event was emitted
            expectEvent(requestTx, 'ReceivedNewRequestIdEvent');

            // Get request ID
            const oracleEvents = await oracleContract.getPastEvents('GetLatestEthPriceEvent');
            const requestId = oracleEvents[0].returnValues.id;

            // Oracles respond
            await oracleContract.setLatestEthPrice(
                sampleEthPrice1,
                callerContract.address,
                requestId,
                { from: oracle1 }
            );

            await oracleContract.setLatestEthPrice(
                sampleEthPrice2,
                callerContract.address,
                requestId,
                { from: oracle2 }
            );

            // Verify price update event was emitted by caller contract
            const callerEvents = await callerContract.getPastEvents('PriceUpdatedEvent');
            assert.equal(callerEvents.length, 1);

            const expectedAverage = sampleEthPrice1.add(sampleEthPrice2).div(web3.utils.toBN(2));
            assert.equal(callerEvents[0].returnValues.ethPrice.toString(), expectedAverage.toString());
            assert.equal(callerEvents[0].returnValues.id, requestId);
        });
    });
});