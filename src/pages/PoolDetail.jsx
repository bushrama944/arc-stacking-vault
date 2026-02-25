import { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ethers } from 'ethers';
import { useWeb3 } from '../context/Web3Context';
import { useStaking } from '../hooks/useStaking';
import ConnectPrompt from '../components/ConnectPrompt';
import { CONTRACTS, ARC_TESTNET } from '../utils/constants';
import { formatUSDC, formatAPR, formatDuration, formatDateTime, shortenAddress, timeUntil } from '../utils/helpers';
import toast from 'react-hot-toast';

export default function PoolDetail() {
  const { address } = useParams();
  const { account, isCorrectChain, signer } = useWeb3();
  const { loading: txLoading, fetchPoolData, doStake, doUnstake, doClaim, doFundRewards } = useStaking(address);

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('stake');

  // Forms
  const [stakeAmt, setStakeAmt] = useState('');
  const [unstakeAmt, setUnstakeAmt] = useState('');
  const [fundAmt, setFundAmt] = useState('');

  const isOwner = data?.owner?.toLowerCase() === account?.toLowerCase();

  const refresh = useCallback(async () => {
    setLoading(true);
    const result = await fetchPoolData();
    if (result) setData(result);
    setLoading(false);
  }, [fetchPoolData]);

  useEffect(() => { if (account && isCorrectChain) refresh(); }, [account, isCorrectChain, refresh]);

  // Auto refresh rewards every 10s
  useEffect(() => {
    if (!account || !isCorrectChain) return;
    const interval = setInterval(refresh, 10000);
    return () => clearInterval(interval);
  }, [account, isCorrectChain, refresh]);

  if (!account || !isCorrectChain) return <ConnectPrompt />;

  if (loading) return (
    <div className="flex flex-col items-center py-20">
      <svg className="animate-spin h-8 w-8 text-neon-500 mb-3" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>
      <p className="text-sm text-stake-muted font-display">Loading pool…</p>
    </div>
  );

  if (!data) return <div className="text-center py-20"><p className="text-stake-muted">Pool not found.</p></div>;

  const stats = data.stats;
  const info = data.stakeInfo;
  const userStaked = info ? Number(info.amount) : 0;
  const pendingRewards = info ? Number(info.pendingRewards) : 0;
  const totalClaimed = info ? Number(info.totalClaimed) : 0;
  const unlockTime = Number(data.unlockTime);
  const isLocked = unlockTime > 0;
  const history = data.history || [];

  const handleStake = async (e) => { e.preventDefault(); await doStake(stakeAmt); setStakeAmt(''); refresh(); };
  const handleUnstake = async (e) => { e.preventDefault(); await doUnstake(unstakeAmt); setUnstakeAmt(''); refresh(); };
  const handleClaim = async () => { await doClaim(); refresh(); };
  const handleFund = async (e) => { e.preventDefault(); await doFundRewards(fundAmt); setFundAmt(''); refresh(); };

  const handleMint = async () => {
    if (!signer) return;
    try {
      const usdc = new ethers.Contract(CONTRACTS.USDC, ['function faucet() external'], signer);
      toast.loading('Minting…', { id: 'mint' });
      const tx = await usdc.faucet(); await tx.wait();
      toast.success('10,000 USDC minted!', { id: 'mint' });
    } catch { toast.error('Mint failed', { id: 'mint' }); }
  };

  return (
    <div className="animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-4 mb-8">
        <Link to="/" className="text-stake-muted hover:text-neon-400 transition-colors">
          <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="15 18 9 12 15 6" /></svg>
        </Link>
        <div className="flex-1">
          <h1 className="font-display font-bold text-2xl sm:text-3xl text-white">{data.name}</h1>
          <div className="flex flex-wrap items-center gap-3 mt-1">
            <span className="font-mono text-xs text-stake-muted">{shortenAddress(address, 8)}</span>
            {isOwner && <span className="px-2.5 py-0.5 rounded-full bg-neon-600/15 text-neon-400 text-xs font-display font-bold border border-neon-500/30">Owner</span>}
            <span className="px-2.5 py-0.5 rounded-full bg-neon-600/15 text-neon-400 text-xs font-display font-bold">{formatAPR(stats.aprBasisPoints)} APR</span>
          </div>
        </div>
        <button onClick={handleMint} className="btn-outline">🪙 Mint USDC</button>
      </div>

      {/* Global Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {[
          ['💰', 'Total Staked', `$${formatUSDC(stats.totalStaked)}`, true],
          ['🎁', 'Reward Pool', `$${formatUSDC(stats.rewardPool)}`, false],
          ['💸', 'Rewards Paid', `$${formatUSDC(stats.totalRewardsPaid)}`, false],
          ['👥', 'Stakers', Number(stats.stakerCount), false],
        ].map(([ic, label, val, glow]) => (
          <div key={label} className={`glass p-4 ${glow ? 'animate-glow' : ''}`}>
            <div className="flex items-center gap-2 text-stake-muted mb-1"><span className="text-sm">{ic}</span><span className="text-[10px] font-display font-bold uppercase tracking-wider">{label}</span></div>
            <p className={`text-xl font-display font-bold ${glow ? 'text-neon-400' : 'text-white'}`}>{val}</p>
          </div>
        ))}
      </div>

      {/* Your Position */}
      <div className="glass p-6 mb-6">
        <h3 className="font-display font-bold text-white mb-4">📊 Your Position</h3>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-stake-dark/60 rounded-xl p-3.5">
            <p className="text-[10px] text-stake-muted uppercase font-display tracking-wider mb-1">Your Stake</p>
            <p className="text-lg font-display font-bold text-white">${formatUSDC(userStaked)}</p>
          </div>
          <div className="bg-stake-dark/60 rounded-xl p-3.5">
            <p className="text-[10px] text-stake-muted uppercase font-display tracking-wider mb-1">Pending Rewards</p>
            <p className="text-lg font-display font-bold text-neon-400">${formatUSDC(pendingRewards)}</p>
          </div>
          <div className="bg-stake-dark/60 rounded-xl p-3.5">
            <p className="text-[10px] text-stake-muted uppercase font-display tracking-wider mb-1">Total Claimed</p>
            <p className="text-lg font-display font-bold text-white">${formatUSDC(totalClaimed)}</p>
          </div>
          <div className="bg-stake-dark/60 rounded-xl p-3.5">
            <p className="text-[10px] text-stake-muted uppercase font-display tracking-wider mb-1">Lock Status</p>
            <p className={`text-lg font-display font-bold ${isLocked ? 'text-amber-400' : 'text-neon-400'}`}>
              {Number(data.lockDuration) === 0 ? 'No Lock' : isLocked ? `🔒 ${timeUntil(unlockTime)}` : '🔓 Unlocked'}
            </p>
          </div>
        </div>
        {pendingRewards > 0 && (
          <button onClick={handleClaim} disabled={txLoading} className="btn-glow mt-4">
            {txLoading ? 'Claiming…' : `🎁 Claim $${formatUSDC(pendingRewards)} Rewards`}
          </button>
        )}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mb-6 bg-stake-panel rounded-xl p-1 w-fit">
        {['stake', 'unstake', ...(isOwner ? ['fund'] : []), 'history'].map(t => (
          <button key={t} onClick={() => setTab(t)} className={`px-5 py-2 rounded-lg font-display text-sm font-bold transition-colors capitalize ${tab === t ? 'bg-neon-600/20 text-neon-400' : 'text-stake-muted hover:text-white'}`}>{t === 'fund' ? 'Fund Rewards' : t}</button>
        ))}
      </div>

      {/* Tab Content */}
      {tab === 'stake' && (
        <div className="glass p-6 animate-slide-up">
          <h3 className="font-display font-bold text-white mb-4">Stake USDC</h3>
          <p className="text-sm text-stake-muted mb-4">Min stake: ${formatUSDC(stats.minStake)} · Lock: {formatDuration(data.lockDuration)}</p>
          <form onSubmit={handleStake} className="flex gap-3">
            <input type="number" step="0.01" min="0" value={stakeAmt} onChange={e => setStakeAmt(e.target.value)} placeholder="Amount (USDC)" className="input flex-1" disabled={txLoading} />
            <button type="submit" disabled={txLoading || !stakeAmt} className="btn-glow shrink-0">{txLoading ? '⏳ Staking…' : '⚡ Stake'}</button>
          </form>
        </div>
      )}

      {tab === 'unstake' && (
        <div className="glass p-6 animate-slide-up">
          <h3 className="font-display font-bold text-white mb-4">Unstake USDC</h3>
          <p className="text-sm text-stake-muted mb-4">Your stake: ${formatUSDC(userStaked)} {isLocked && <span className="text-amber-400">· 🔒 Locked until {timeUntil(unlockTime)}</span>}</p>
          <form onSubmit={handleUnstake} className="flex gap-3">
            <input type="number" step="0.01" min="0" value={unstakeAmt} onChange={e => setUnstakeAmt(e.target.value)} placeholder="Amount (USDC)" className="input flex-1" disabled={txLoading || isLocked} />
            <button type="submit" disabled={txLoading || !unstakeAmt || isLocked} className="btn-red shrink-0">{txLoading ? '⏳ Unstaking…' : '📤 Unstake'}</button>
          </form>
        </div>
      )}

      {tab === 'fund' && isOwner && (
        <div className="glass p-6 animate-slide-up">
          <h3 className="font-display font-bold text-white mb-4">Fund Reward Pool</h3>
          <p className="text-sm text-stake-muted mb-4">Current reward pool: ${formatUSDC(stats.rewardPool)}</p>
          <form onSubmit={handleFund} className="flex gap-3">
            <input type="number" step="0.01" min="0" value={fundAmt} onChange={e => setFundAmt(e.target.value)} placeholder="Amount (USDC)" className="input flex-1" disabled={txLoading} />
            <button type="submit" disabled={txLoading || !fundAmt} className="btn-glow shrink-0">{txLoading ? '⏳ Funding…' : '🎁 Fund'}</button>
          </form>
        </div>
      )}

      {tab === 'history' && (
        history.length === 0 ? (
          <div className="text-center py-16"><p className="text-stake-muted">No transactions yet.</p></div>
        ) : (
          <div className="glass overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead><tr className="border-b border-stake-border/50">
                  <th className="text-left px-5 py-3 text-xs font-display uppercase tracking-wider text-stake-muted">Time</th>
                  <th className="text-left px-5 py-3 text-xs font-display uppercase tracking-wider text-stake-muted">Action</th>
                  <th className="text-right px-5 py-3 text-xs font-display uppercase tracking-wider text-stake-muted">Amount</th>
                  <th className="text-left px-5 py-3 text-xs font-display uppercase tracking-wider text-stake-muted">User</th>
                </tr></thead>
                <tbody>
                  {[...history].reverse().map((h, i) => (
                    <tr key={i} className="border-b border-stake-border/20 hover:bg-stake-surface/30 transition-colors">
                      <td className="px-5 py-3 font-mono text-xs text-stake-muted">{formatDateTime(h.timestamp)}</td>
                      <td className="px-5 py-3 font-display text-sm text-white font-bold">{h.action}</td>
                      <td className="px-5 py-3 font-mono text-sm text-right text-neon-400">${formatUSDC(h.amount)}</td>
                      <td className="px-5 py-3 font-mono text-xs text-stake-muted">{shortenAddress(h.user)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )
      )}

      {/* Pool Info */}
      <div className="mt-8 glass p-5">
        <h3 className="font-display font-bold text-white mb-3 text-sm">Pool Info</h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div><span className="text-stake-muted">Contract</span><p className="font-mono text-white mt-0.5">{shortenAddress(address, 6)}</p></div>
          <div><span className="text-stake-muted">APR</span><p className="font-display font-bold text-neon-400 mt-0.5">{formatAPR(stats.aprBasisPoints)}</p></div>
          <div><span className="text-stake-muted">Min Stake</span><p className="font-display font-bold text-white mt-0.5">${formatUSDC(stats.minStake)}</p></div>
          <div><span className="text-stake-muted">Lock Duration</span><p className="font-display font-bold text-white mt-0.5">{formatDuration(data.lockDuration)}</p></div>
        </div>
        <a href={`${ARC_TESTNET.explorer}/address/${address}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 mt-3 text-xs text-stake-muted hover:text-neon-400 transition-colors">
          View on Explorer <svg className="h-3 w-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6" /><polyline points="15 3 21 3 21 9" /><line x1="10" y1="14" x2="21" y2="3" /></svg>
        </a>
      </div>
    </div>
  );
}
