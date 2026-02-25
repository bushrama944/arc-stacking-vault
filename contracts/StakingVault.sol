// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";

/**
 * @title StakingVault
 * @notice A time-based staking vault where users stake USDC and earn rewards.
 * @dev Rewards accrue per second based on a configurable APR.
 *      Owner funds the reward pool; stakers earn proportional rewards.
 */
contract StakingVault is ReentrancyGuard {
    using SafeERC20 for IERC20;

    // ─── Structs ──────────────────────────────────────────────────────────────
    struct StakeInfo {
        uint256 amount;
        uint256 rewardDebt;
        uint256 pendingRewards;
        uint256 stakedAt;
        uint256 lastClaimAt;
        uint256 totalClaimed;
    }

    struct VaultStats {
        uint256 totalStaked;
        uint256 totalRewardsPaid;
        uint256 rewardPool;
        uint256 stakerCount;
        uint256 aprBasisPoints;
        uint256 minStake;
    }

    struct StakeEvent {
        uint256 timestamp;
        string action;
        uint256 amount;
        address user;
    }

    // ─── State ────────────────────────────────────────────────────────────────
    address public owner;
    IERC20 public stakingToken;
    string public vaultName;

    uint256 public totalStaked;
    uint256 public totalRewardsPaid;
    uint256 public rewardPool;
    uint256 public stakerCount;

    uint256 public aprBasisPoints; // 500 = 5%, 1000 = 10%, etc.
    uint256 public minStakeAmount;
    uint256 public lockDuration; // seconds (0 = no lock)

    uint256 private constant BASIS_POINTS = 10000;
    uint256 private constant SECONDS_PER_YEAR = 365 days;

    mapping(address => StakeInfo) public stakes;
    mapping(address => bool) public isStaker;
    StakeEvent[] public history;

    // ─── Events ───────────────────────────────────────────────────────────────
    event Staked(address indexed user, uint256 amount, uint256 timestamp);
    event Unstaked(address indexed user, uint256 amount, uint256 rewards, uint256 timestamp);
    event RewardsClaimed(address indexed user, uint256 amount, uint256 timestamp);
    event RewardPoolFunded(address indexed funder, uint256 amount, uint256 timestamp);
    event APRUpdated(uint256 oldAPR, uint256 newAPR, uint256 timestamp);

    // ─── Modifiers ────────────────────────────────────────────────────────────
    modifier onlyOwner() {
        require(msg.sender == owner, "StakingVault: caller is not owner");
        _;
    }

    modifier hasStake() {
        require(stakes[msg.sender].amount > 0, "StakingVault: no active stake");
        _;
    }

    // ─── Constructor ──────────────────────────────────────────────────────────
    constructor(
        address _owner,
        address _stakingToken,
        string memory _vaultName,
        uint256 _aprBasisPoints,
        uint256 _minStakeAmount,
        uint256 _lockDuration
    ) {
        require(_owner != address(0), "StakingVault: owner is zero address");
        require(_stakingToken != address(0), "StakingVault: token is zero address");
        require(_aprBasisPoints > 0 && _aprBasisPoints <= 5000, "StakingVault: APR 0.01%-50%");

        owner = _owner;
        stakingToken = IERC20(_stakingToken);
        vaultName = _vaultName;
        aprBasisPoints = _aprBasisPoints;
        minStakeAmount = _minStakeAmount;
        lockDuration = _lockDuration;
    }

    // ─── Core Functions ───────────────────────────────────────────────────────

    /**
     * @notice Stake tokens into the vault.
     */
    function stake(uint256 _amount) external nonReentrant {
        require(_amount >= minStakeAmount, "StakingVault: below minimum stake");

        // If existing stake, calculate pending rewards first
        if (stakes[msg.sender].amount > 0) {
            uint256 pending = _calculateRewards(msg.sender);
            stakes[msg.sender].pendingRewards += pending;
        }

        stakingToken.safeTransferFrom(msg.sender, address(this), _amount);

        if (!isStaker[msg.sender]) {
            isStaker[msg.sender] = true;
            stakerCount++;
            stakes[msg.sender].stakedAt = block.timestamp;
        }

        stakes[msg.sender].amount += _amount;
        stakes[msg.sender].lastClaimAt = block.timestamp;
        totalStaked += _amount;

        history.push(StakeEvent({
            timestamp: block.timestamp,
            action: "Stake",
            amount: _amount,
            user: msg.sender
        }));

        emit Staked(msg.sender, _amount, block.timestamp);
    }

    /**
     * @notice Unstake tokens and collect pending rewards.
     */
    function unstake(uint256 _amount) external nonReentrant hasStake {
        StakeInfo storage info = stakes[msg.sender];
        require(_amount > 0 && _amount <= info.amount, "StakingVault: invalid amount");

        if (lockDuration > 0) {
            require(
                block.timestamp >= info.stakedAt + lockDuration,
                "StakingVault: tokens still locked"
            );
        }

        // Calculate and pay rewards
        uint256 pending = _calculateRewards(msg.sender) + info.pendingRewards;
        info.pendingRewards = 0;
        info.lastClaimAt = block.timestamp;

        uint256 rewardsToPay = 0;
        if (pending > 0 && rewardPool >= pending) {
            rewardsToPay = pending;
            rewardPool -= pending;
            totalRewardsPaid += pending;
            info.totalClaimed += pending;
        }

        info.amount -= _amount;
        totalStaked -= _amount;

        if (info.amount == 0) {
            isStaker[msg.sender] = false;
            stakerCount--;
        }

        // Transfer stake + rewards
        uint256 totalTransfer = _amount + rewardsToPay;
        stakingToken.safeTransfer(msg.sender, totalTransfer);

        history.push(StakeEvent({
            timestamp: block.timestamp,
            action: "Unstake",
            amount: _amount,
            user: msg.sender
        }));

        emit Unstaked(msg.sender, _amount, rewardsToPay, block.timestamp);
    }

    /**
     * @notice Claim accumulated rewards without unstaking.
     */
    function claimRewards() external nonReentrant hasStake {
        uint256 pending = _calculateRewards(msg.sender) + stakes[msg.sender].pendingRewards;
        require(pending > 0, "StakingVault: no rewards to claim");
        require(rewardPool >= pending, "StakingVault: reward pool insufficient");

        stakes[msg.sender].pendingRewards = 0;
        stakes[msg.sender].lastClaimAt = block.timestamp;
        stakes[msg.sender].totalClaimed += pending;

        rewardPool -= pending;
        totalRewardsPaid += pending;

        stakingToken.safeTransfer(msg.sender, pending);

        history.push(StakeEvent({
            timestamp: block.timestamp,
            action: "Claim Rewards",
            amount: pending,
            user: msg.sender
        }));

        emit RewardsClaimed(msg.sender, pending, block.timestamp);
    }

    /**
     * @notice Fund the reward pool. Anyone can fund it.
     */
    function fundRewardPool(uint256 _amount) external nonReentrant {
        require(_amount > 0, "StakingVault: amount must be > 0");
        stakingToken.safeTransferFrom(msg.sender, address(this), _amount);
        rewardPool += _amount;

        history.push(StakeEvent({
            timestamp: block.timestamp,
            action: "Fund Rewards",
            amount: _amount,
            user: msg.sender
        }));

        emit RewardPoolFunded(msg.sender, _amount, block.timestamp);
    }

    /**
     * @notice Update APR. Only owner.
     */
    function setAPR(uint256 _newAPR) external onlyOwner {
        require(_newAPR > 0 && _newAPR <= 5000, "StakingVault: APR 0.01%-50%");
        uint256 oldAPR = aprBasisPoints;
        aprBasisPoints = _newAPR;
        emit APRUpdated(oldAPR, _newAPR, block.timestamp);
    }

    // ─── View Functions ───────────────────────────────────────────────────────

    function _calculateRewards(address _user) internal view returns (uint256) {
        StakeInfo storage info = stakes[_user];
        if (info.amount == 0 || info.lastClaimAt == 0) return 0;

        uint256 elapsed = block.timestamp - info.lastClaimAt;
        // reward = staked * APR * elapsed / SECONDS_PER_YEAR / BASIS_POINTS
        uint256 reward = (info.amount * aprBasisPoints * elapsed) / (SECONDS_PER_YEAR * BASIS_POINTS);
        return reward;
    }

    function getPendingRewards(address _user) external view returns (uint256) {
        return _calculateRewards(_user) + stakes[_user].pendingRewards;
    }

    function getStakeInfo(address _user) external view returns (StakeInfo memory) {
        StakeInfo memory info = stakes[_user];
        info.pendingRewards = _calculateRewards(_user) + info.pendingRewards;
        return info;
    }

    function getVaultStats() external view returns (VaultStats memory) {
        return VaultStats({
            totalStaked: totalStaked,
            totalRewardsPaid: totalRewardsPaid,
            rewardPool: rewardPool,
            stakerCount: stakerCount,
            aprBasisPoints: aprBasisPoints,
            minStake: minStakeAmount
        });
    }

    function getHistory() external view returns (StakeEvent[] memory) {
        return history;
    }

    function getHistoryCount() external view returns (uint256) {
        return history.length;
    }

    function getUnlockTime(address _user) external view returns (uint256) {
        if (lockDuration == 0) return 0;
        if (stakes[_user].stakedAt == 0) return 0;
        uint256 unlock = stakes[_user].stakedAt + lockDuration;
        return unlock > block.timestamp ? unlock : 0;
    }
}
