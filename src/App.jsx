import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { Web3Provider } from './context/Web3Context';
import Navbar from './components/Navbar';
import Dashboard from './pages/Dashboard';
import CreatePool from './pages/CreatePool';
import PoolDetail from './pages/PoolDetail';

export default function App() {
  return (
    <Web3Provider>
      <BrowserRouter>
        <div className="min-h-screen mesh-bg relative">
          <div className="relative z-10">
            <Navbar />
            <main className="mx-auto max-w-7xl px-4 sm:px-6 py-8">
              <Routes>
                <Route path="/" element={<Dashboard />} />
                <Route path="/create" element={<CreatePool />} />
                <Route path="/pool/:address" element={<PoolDetail />} />
              </Routes>
            </main>
            <footer className="border-t border-stake-border/30 py-6 mt-12">
              <div className="mx-auto max-w-7xl px-6 flex items-center justify-between">
                <p className="text-xs text-stake-muted font-mono">ARC Staking Vault — Built on Arc Testnet</p>
                <p className="text-xs text-stake-muted/50 font-mono">Earn Rewards on Chain</p>
              </div>
            </footer>
          </div>
        </div>
        <Toaster position="bottom-right" toastOptions={{ style: { background: '#0a1f15', color: '#fff', border: '1px solid #1e3f2e', fontFamily: '"Nunito Sans",sans-serif', fontSize: '14px' }, success: { iconTheme: { primary: '#10b981', secondary: '#fff' } }, error: { iconTheme: { primary: '#ef4444', secondary: '#fff' } } }} />
      </BrowserRouter>
    </Web3Provider>
  );
}
