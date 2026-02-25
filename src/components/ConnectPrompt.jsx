import { useWeb3 } from '../context/Web3Context';

export default function ConnectPrompt() {
  const { connectWallet, isConnecting, switchChain, isCorrectChain, account } = useWeb3();

  if (account && !isCorrectChain) {
    return (
      <div className="flex items-center justify-center min-h-[60vh] animate-fade-in">
        <div className="glass p-10 max-w-md text-center">
          <div className="h-16 w-16 mx-auto mb-5 rounded-2xl bg-red-500/15 border border-red-500/30 flex items-center justify-center">
            <svg className="h-8 w-8 text-red-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" /><line x1="12" y1="9" x2="12" y2="13" /><line x1="12" y1="17" x2="12.01" y2="17" /></svg>
          </div>
          <h2 className="font-display font-bold text-xl text-white mb-2">Wrong Network</h2>
          <p className="text-sm text-stake-muted mb-6">Switch to Arc Testnet to continue.</p>
          <button onClick={switchChain} className="btn-glow w-full">Switch to Arc Testnet</button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-center min-h-[60vh] animate-fade-in">
      <div className="glass p-10 max-w-md text-center">
        <div className="h-16 w-16 mx-auto mb-5 rounded-2xl bg-gradient-to-br from-neon-500/20 to-neon-400/20 border border-neon-500/30 flex items-center justify-center">
          <svg className="h-8 w-8 text-neon-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="2" y="6" width="20" height="14" rx="2" /><path d="M2 10h20" /><circle cx="16" cy="14" r="1.5" fill="currentColor" /></svg>
        </div>
        <h2 className="font-display font-bold text-xl text-white mb-2">Connect Your Wallet</h2>
        <p className="text-sm text-stake-muted mb-6">Connect MetaMask to start staking on Arc Testnet and earn rewards.</p>
        <button onClick={connectWallet} disabled={isConnecting} className="btn-glow w-full">{isConnecting ? 'Connecting…' : '⚡ Connect MetaMask'}</button>
      </div>
    </div>
  );
}
