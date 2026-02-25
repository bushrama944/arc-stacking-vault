import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useWeb3 } from '../context/Web3Context';
import ConnectPrompt from '../components/ConnectPrompt';
import { parseUSDC, parseError } from '../utils/helpers';
import toast from 'react-hot-toast';

export default function CreatePool() {
  const { account, isCorrectChain, getFactory } = useWeb3();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [apr, setApr] = useState('5');
  const [minStake, setMinStake] = useState('1');
  const [lockDays, setLockDays] = useState('0');
  const [creating, setCreating] = useState(false);

  if (!account || !isCorrectChain) return <ConnectPrompt />;

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!name.trim()) { toast.error('Enter pool name'); return; }
    const factory = getFactory();
    if (!factory) return;

    setCreating(true);
    try {
      toast.loading('Deploying pool…', { id: 'create' });
      const aprBP = Math.round(parseFloat(apr) * 100); // 5% = 500 basis points
      const minAmt = parseUSDC(minStake);
      const lockSec = Math.round(parseFloat(lockDays) * 86400);
      const tx = await factory.createPool(name.trim(), aprBP, minAmt, lockSec);
      const receipt = await tx.wait();
      const event = receipt.logs.find(l => { try { return factory.interface.parseLog(l)?.name === 'PoolCreated'; } catch { return false; } });
      let addr;
      if (event) addr = factory.interface.parseLog(event).args.poolAddress;
      toast.success('Pool created!', { id: 'create' });
      navigate(addr ? `/pool/${addr}` : '/');
    } catch (e) { toast.error(parseError(e), { id: 'create' }); }
    finally { setCreating(false); }
  };

  return (
    <div className="animate-fade-in max-w-2xl mx-auto">
      <div className="mb-8">
        <h1 className="font-display font-bold text-3xl text-white mb-1">Create Staking Pool</h1>
        <p className="text-stake-muted text-sm">Deploy a new rewards pool on Arc Testnet.</p>
      </div>

      <div className="glass p-8">
        <div className="flex items-center gap-4 mb-8 pb-6 border-b border-stake-border/50">
          <div className="h-14 w-14 rounded-2xl bg-gradient-to-br from-neon-500/20 to-neon-400/20 border border-neon-500/30 flex items-center justify-center shrink-0">
            <svg className="h-7 w-7 text-neon-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10" /><path d="M12 6v6l4 2" /></svg>
          </div>
          <div>
            <h3 className="font-display font-bold text-white">New StakingVault Contract</h3>
            <p className="text-xs text-stake-muted">Deploys a new smart contract with you as owner.</p>
          </div>
        </div>

        <form onSubmit={handleCreate} className="space-y-5">
          <div>
            <label className="block text-sm font-display font-bold text-stake-muted mb-2">Pool Name</label>
            <input type="text" value={name} onChange={e => setName(e.target.value)} placeholder="e.g., USDC High-Yield Pool" className="input text-lg" maxLength={80} disabled={creating} />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-display font-bold text-stake-muted mb-2">APR (%)</label>
              <input type="number" step="0.01" min="0.01" max="50" value={apr} onChange={e => setApr(e.target.value)} className="input" disabled={creating} />
              <p className="text-xs text-stake-muted mt-1">0.01% – 50%</p>
            </div>
            <div>
              <label className="block text-sm font-display font-bold text-stake-muted mb-2">Min Stake (USDC)</label>
              <input type="number" step="0.01" min="0" value={minStake} onChange={e => setMinStake(e.target.value)} className="input" disabled={creating} />
            </div>
            <div>
              <label className="block text-sm font-display font-bold text-stake-muted mb-2">Lock Period (Days)</label>
              <input type="number" min="0" value={lockDays} onChange={e => setLockDays(e.target.value)} className="input" disabled={creating} />
              <p className="text-xs text-stake-muted mt-1">0 = no lock</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-2">
            {[['⚡', 'Time-Based Rewards', 'Earn rewards every second based on APR.'],
              ['🔒', 'Locked Funds', 'Tokens stay in contract until unstaked.'],
              ['🎁', 'Reward Pool', 'Owner funds the reward pool for stakers.'],
              ['📊', 'Full Transparency', 'All activity recorded on-chain.']
            ].map(([ic, t, d]) => (
              <div key={t} className="bg-stake-dark/60 rounded-xl p-3 border border-stake-border/30">
                <div className="flex items-center gap-2 mb-1"><span>{ic}</span><span className="font-display font-bold text-sm text-white">{t}</span></div>
                <p className="text-xs text-stake-muted">{d}</p>
              </div>
            ))}
          </div>

          <button type="submit" disabled={creating || !name.trim()} className="btn-glow w-full py-3 text-base">
            {creating ? '⏳ Deploying Contract…' : '🚀 Deploy Staking Pool'}
          </button>
        </form>
      </div>
    </div>
  );
}
