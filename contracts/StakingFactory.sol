// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "./StakingVault.sol";

/**
 * @title StakingFactory
 * @notice Factory to deploy and track StakingVault pools.
 */
contract StakingFactory {

    address public usdcToken;
    address[] public allPools;

    mapping(address => address[]) public userPools;

    struct PoolInfo {
        address poolAddress;
        address owner;
        string poolName;
        uint256 aprBasisPoints;
        uint256 createdAt;
    }

    mapping(address => PoolInfo) public poolInfo;

    event PoolCreated(
        address indexed owner,
        address indexed poolAddress,
        string poolName,
        uint256 aprBasisPoints,
        uint256 timestamp
    );

    constructor(address _usdcToken) {
        require(_usdcToken != address(0), "StakingFactory: token is zero address");
        usdcToken = _usdcToken;
    }

    /**
     * @notice Create a new staking pool.
     * @param _name Pool name.
     * @param _aprBasisPoints APR in basis points (e.g. 500 = 5%).
     * @param _minStake Minimum stake amount.
     * @param _lockDuration Lock duration in seconds (0 for no lock).
     */
    function createPool(
        string calldata _name,
        uint256 _aprBasisPoints,
        uint256 _minStake,
        uint256 _lockDuration
    ) external returns (address poolAddress) {
        require(bytes(_name).length > 0, "StakingFactory: name required");

        StakingVault pool = new StakingVault(
            msg.sender,
            usdcToken,
            _name,
            _aprBasisPoints,
            _minStake,
            _lockDuration
        );
        poolAddress = address(pool);

        allPools.push(poolAddress);
        userPools[msg.sender].push(poolAddress);
        poolInfo[poolAddress] = PoolInfo({
            poolAddress: poolAddress,
            owner: msg.sender,
            poolName: _name,
            aprBasisPoints: _aprBasisPoints,
            createdAt: block.timestamp
        });

        emit PoolCreated(msg.sender, poolAddress, _name, _aprBasisPoints, block.timestamp);
    }

    function getUserPools(address _user) external view returns (address[] memory) {
        return userPools[_user];
    }

    function getAllPools() external view returns (address[] memory) {
        return allPools;
    }

    function getTotalPoolCount() external view returns (uint256) {
        return allPools.length;
    }

    function getPoolInfo(address _pool) external view returns (PoolInfo memory) {
        return poolInfo[_pool];
    }
}
