import { useState, useCallback } from 'react';
import { ethers } from 'ethers';
import { useWeb3 } from '../context/Web3Context';
import StakingVaultABI from '../abi/StakingVault.json';
import { parseUSDC, parseError } from '../utils/helpers';
import { CONTRACTS } from '../utils/constants';
import toast from 'react-hot-toast';

export function useStaking(poolAddress) {
  const { signer, provider, account } = useWeb3();
  const [loading, setLoading] = useState(false);

  const getPool = useCallback(() => {
    if (!signer || !poolAddress) return null;
    return new ethers.Contract(poolAddress, StakingVaultABI, signer);
  }, [signer, poolAddress]);

  const getPoolRead = useCallback(() => {
    if (!provider || !poolAddress) return null;
    return new ethers.Contract(poolAddress, StakingVaultABI, provider);
  }, [provider, poolAddress]);

  const fetchPoolData = useCallback(async () => {
    const pool = getPoolRead() || getPool();
    if (!pool) return null;
    try {
      const [name, owner, stats, history, lockDuration] = await Promise.all([
        pool.vaultName(), pool.owner(), pool.getVaultStats(), pool.getHistory(), pool.lockDuration(),
      ]);
      let stakeInfo = null;
      let unlockTime = 0;
      if (account) {
        try {
          stakeInfo = await pool.getStakeInfo(account);
          unlockTime = await pool.getUnlockTime(account);
        } catch {}
      }
      return { name, owner, stats, history, stakeInfo, unlockTime, lockDuration };
    } catch (e) { console.error(e); return null; }
  }, [getPool, getPoolRead, account]);

  const doStake = useCallback(async (amount) => {
    const pool = getPool();
    if (!pool || !signer) throw new Error('Not connected');
    setLoading(true);
    try {
      const parsed = parseUSDC(amount);
      const usdc = new ethers.Contract(CONTRACTS.USDC, [
        'function approve(address,uint256) returns (bool)',
        'function allowance(address,address) view returns (uint256)',
      ], signer);
      const allowance = await usdc.allowance(account, poolAddress);
      if (allowance < parsed) {
        toast.loading('Approving USDC…', { id: 'approve' });
        const tx1 = await usdc.approve(poolAddress, parsed);
        await tx1.wait();
        toast.success('Approved!', { id: 'approve' });
      }
      toast.loading('Staking…', { id: 'stake' });
      const tx = await pool.stake(parsed);
      await tx.wait();
      toast.success('Staked successfully!', { id: 'stake' });
    } catch (e) { toast.error(parseError(e), { id: 'stake' }); throw e; }
    finally { setLoading(false); }
  }, [getPool, signer, account, poolAddress]);

  const doUnstake = useCallback(async (amount) => {
    const pool = getPool();
    if (!pool) throw new Error('Not connected');
    setLoading(true);
    try {
      toast.loading('Unstaking…', { id: 'unstake' });
      const tx = await pool.unstake(parseUSDC(amount));
      await tx.wait();
      toast.success('Unstaked + rewards collected!', { id: 'unstake' });
    } catch (e) { toast.error(parseError(e), { id: 'unstake' }); throw e; }
    finally { setLoading(false); }
  }, [getPool]);

  const doClaim = useCallback(async () => {
    const pool = getPool();
    if (!pool) throw new Error('Not connected');
    setLoading(true);
    try {
      toast.loading('Claiming rewards…', { id: 'claim' });
      const tx = await pool.claimRewards();
      await tx.wait();
      toast.success('Rewards claimed!', { id: 'claim' });
    } catch (e) { toast.error(parseError(e), { id: 'claim' }); throw e; }
    finally { setLoading(false); }
  }, [getPool]);

  const doFundRewards = useCallback(async (amount) => {
    const pool = getPool();
    if (!pool || !signer) throw new Error('Not connected');
    setLoading(true);
    try {
      const parsed = parseUSDC(amount);
      const usdc = new ethers.Contract(CONTRACTS.USDC, [
        'function approve(address,uint256) returns (bool)',
        'function allowance(address,address) view returns (uint256)',
      ], signer);
      const allowance = await usdc.allowance(account, poolAddress);
      if (allowance < parsed) {
        toast.loading('Approving…', { id: 'fapprove' });
        const tx1 = await usdc.approve(poolAddress, parsed);
        await tx1.wait();
        toast.success('Approved!', { id: 'fapprove' });
      }
      toast.loading('Funding reward pool…', { id: 'fund' });
      const tx = await pool.fundRewardPool(parsed);
      await tx.wait();
      toast.success('Reward pool funded!', { id: 'fund' });
    } catch (e) { toast.error(parseError(e), { id: 'fund' }); throw e; }
    finally { setLoading(false); }
  }, [getPool, signer, account, poolAddress]);

  return { loading, fetchPoolData, doStake, doUnstake, doClaim, doFundRewards };
}
