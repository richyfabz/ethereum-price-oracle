// SPDX-License-Identifier: MIT
pragma solidity 0.5.0;

interface CallerContractInterface {
    function callback(uint256 _ethPrice, uint256 _id) external;
}
