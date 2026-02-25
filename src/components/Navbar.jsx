import { Link, useLocation } from 'react-router-dom';
import { useWeb3 } from '../context/Web3Context';
import { shortenAddress } from '../utils/helpers';

export default function Navbar() {
  const { account, isConnecting, isCorrectChain, connectWallet, switchChain, disconnect } = useWeb3();
  const loc = useLocation();

  return (
    <header className="sticky top-0 z-50 border-b border-stake-border/60 bg-stake-dark/80 backdrop-blur-2xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
        <Link to="/" className="flex items-center gap-3 group">
          <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-neon-500 to-neon-400 flex items-center justify-center shadow-lg shadow-neon-600/20">
            <svg className="h-5 w-5 text-stake-dark" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 2v20M17 7l-5-5-5 5" /><circle cx="12" cy="14" r="4" fill="currentColor" opacity="0.3" />
            </svg>
          </div>
          <div>
            <span className="font-display font-bold text-lg text-white">ARC <span className="text-neon-400">Staking</span></span>
            <span className="hidden sm:block text-[10px] font-mono text-stake-muted uppercase tracking-widest -mt-0.5">Rewards Vault</span>
          </div>
        </Link>

        <nav className="hidden md:flex items-center gap-1">
          {[['/', 'Dashboard'], ['/create', 'Create Pool']].map(([to, label]) => (
            <Link key={to} to={to} className={`px-4 py-2 rounded-lg font-display text-sm font-bold transition-colors ${loc.pathname === to ? 'bg-neon-600/15 text-neon-400' : 'text-stake-muted hover:text-white hover:bg-stake-surface/50'}`}>{label}</Link>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          {account && !isCorrectChain && <button onClick={switchChain} className="btn-red text-xs py-2 px-3">Wrong Network</button>}
          {!account ? (
            <button onClick={connectWallet} disabled={isConnecting} className="btn-glow">{isConnecting ? 'Connecting…' : '⚡ Connect Wallet'}</button>
          ) : (
            <div className="flex items-center gap-2">
              <div className="hidden sm:flex items-center gap-2 px-3 py-2 glass text-sm">
                <div className="h-2 w-2 rounded-full bg-neon-400 animate-pulse" />
                <span className="font-mono text-xs text-stake-muted">{shortenAddress(account)}</span>
              </div>
              <button onClick={disconnect} className="btn-outline py-2 px-3" title="Disconnect">
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4" /><polyline points="16 17 21 12 16 7" /><line x1="21" y1="12" x2="9" y2="12" /></svg>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
