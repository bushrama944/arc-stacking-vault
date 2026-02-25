import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { ethers } from 'ethers';
import { useWeb3 } from '../context/Web3Context';
import ConnectPrompt from '../components/ConnectPrompt';
import StakingVaultABI from '../abi/StakingVault.json';
import { CONTRACTS } from '../utils/constants';
import { formatUSDC, formatAPR, shortenAddress } from '../utils/helpers';
import toast from 'react-hot-toast';

export default function Dashboard() {
  const { account, isCorrectChain, getFactory, provider, signer } = useWeb3();
  const [pools, setPools] = useState([]);
  const [loading, setLoading] = useState(true);
  const [totals, setTotals] = useState({ pools: 0, staked: 0n, rewards: 0n, stakers: 0 });

  const fetchPools = useCallback(async () => {
    const factory = getFactory();
    if (!factory || !account) { setLoading(false); return; }
    setLoading(true);
    try {
      const addrs = await factory.getUserPools(account);
      const data = await Promise.all(addrs.map(async (addr) => {
        try {
          const pool = new ethers.Contract(addr, StakingVaultABI, provider);
          const [name, stats] = await Promise.all([pool.vaultName(), pool.getVaultStats()]);
          return { address: addr, name, totalStaked: stats.totalStaked, rewardPool: stats.rewardPool, stakerCount: Number(stats.stakerCount), apr: Number(stats.aprBasisPoints) };
        } catch { return { address: addr, name: 'Unknown', totalStaked: 0n, rewardPool: 0n, stakerCount: 0, apr: 0 }; }
      }));
      setPools(data);
      const t = data.reduce((a, p) => ({ pools: a.pools + 1, staked: a.staked + BigInt(p.totalStaked || 0), rewards: a.rewards + BigInt(p.rewardPool || 0), stakers: a.stakers + p.stakerCount }), { pools: 0, staked: 0n, rewards: 0n, stakers: 0 });
      setTotals(t);
    } catch (e) { console.error(e); } finally { setLoading(false); }
  }, [getFactory, account, provider]);

  useEffect(() => { if (account && isCorrectChain) fetchPools(); }, [account, isCorrectChain, fetchPools]);

  if (!account || !isCorrectChain) return <ConnectPrompt />;

  const handleMint = async () => {
    if (!signer) return;
    try {
      const usdc = new ethers.Contract(CONTRACTS.USDC, ['function faucet() external'], signer);
      toast.loading('Minting…', { id: 'mint' });
      const tx = await usdc.faucet();
      await tx.wait();
      toast.success('10,000 Test USDC minted!', { id: 'mint' });
    } catch (e) { toast.error('Mint failed', { id: 'mint' }); }
  };

  return (
    <div className="animate-fade-in">
      <div className="mb-8">
        <h1 className="font-display font-bold text-3xl sm:text-4xl text-white mb-1">Staking Dashboard</h1>
        <p className="text-stake-muted text-sm">Manage your staking pools and earn rewards on Arc Testnet.</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-10">
        {[
          ['⚡', 'Active Pools', totals.pools, true],
          ['💰', 'Total Staked', `$${formatUSDC(totals.staked)}`, false],
          ['🎁', 'Reward Pools', `$${formatUSDC(totals.rewards)}`, false],
          ['👥', 'Total Stakers', totals.stakers, false],
        ].map(([icon, label, value, glow]) => (
          <div key={label} className={`glass p-5 ${glow ? 'animate-glow' : ''}`}>
            <div className="flex items-center gap-2 text-stake-muted mb-1"><span>{icon}</span><span className="text-xs font-display font-bold uppercase tracking-wider">{label}</span></div>
            <p className={`text-2xl font-display font-bold ${glow ? 'text-neon-400' : 'text-white'}`}>{value}</p>
          </div>
        ))}
      </div>

      {/* Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
        <h2 className="font-display font-bold text-xl text-white">Your Pools</h2>
        <div className="flex gap-2">
          <button onClick={handleMint} className="btn-outline">🪙 Mint USDC</button>
          <Link to="/create" className="btn-glow">+ New Pool</Link>
        </div>
      </div>

      {loading ? (
        <div className="flex flex-col items-center py-16">
          <svg className="animate-spin h-8 w-8 text-neon-500 mb-3" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>
          <p className="text-sm text-stake-muted font-display">Loading pools…</p>
        </div>
      ) : pools.length === 0 ? (
        <div className="flex flex-col items-center py-16 text-center">
          <svg className="h-16 w-16 text-stake-muted/30 mb-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="12" cy="12" r="10" /><path d="M12 6v6l4 2" /></svg>
          <h3 className="font-display font-bold text-lg text-white mb-2">No Pools Yet</h3>
          <p className="text-sm text-stake-muted max-w-sm mb-6">Create your first staking pool to start earning rewards.</p>
          <Link to="/create" className="btn-glow">Create Your First Pool</Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {pools.map((p, i) => (
            <Link key={p.address} to={`/pool/${p.address}`} className="glass-hover p-5 block" style={{ animationDelay: `${i * 80}ms` }}>
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h3 className="font-display font-bold text-lg text-white mb-0.5">{p.name}</h3>
                  <p className="font-mono text-xs text-stake-muted">{shortenAddress(p.address, 6)}</p>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-neon-600/15 text-neon-400 text-xs font-display font-bold">{formatAPR(p.apr)} APR</span>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-stake-dark/60 rounded-lg p-2.5">
                  <p className="text-[10px] text-stake-muted uppercase font-display tracking-wider">Total Staked</p>
                  <p className="text-sm font-display font-bold text-white">${formatUSDC(p.totalStaked)}</p>
                </div>
                <div className="bg-stake-dark/60 rounded-lg p-2.5">
                  <p className="text-[10px] text-stake-muted uppercase font-display tracking-wider">Reward Pool</p>
                  <p className="text-sm font-display font-bold text-neon-400">${formatUSDC(p.rewardPool)}</p>
                </div>
              </div>
              <div className="mt-3 flex items-center gap-2 text-xs text-stake-muted">
                <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4-4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 00-3-3.87" /><path d="M16 3.13a4 4 0 010 7.75" /></svg>
                {p.stakerCount} stakers
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
