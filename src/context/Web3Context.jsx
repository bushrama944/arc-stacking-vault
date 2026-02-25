import { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { ethers } from 'ethers';
import { ARC_TESTNET, CONTRACTS } from '../utils/constants';
import StakingFactoryABI from '../abi/StakingFactory.json';
import MockUSDCABI from '../abi/MockUSDC.json';

const Web3Context = createContext(null);

export function Web3Provider({ children }) {
  const [account, setAccount] = useState(null);
  const [provider, setProvider] = useState(null);
  const [signer, setSigner] = useState(null);
  const [chainId, setChainId] = useState(null);
  const [isConnecting, setIsConnecting] = useState(false);

  const isCorrectChain = chainId === Number(ARC_TESTNET.chainId);

  const switchChain = useCallback(async () => {
    if (!window.ethereum) return;
    try {
      await window.ethereum.request({ method: 'wallet_switchEthereumChain', params: [{ chainId: ARC_TESTNET.chainIdHex }] });
    } catch (e) {
      if (e.code === 4902) {
        await window.ethereum.request({
          method: 'wallet_addEthereumChain',
          params: [{ chainId: ARC_TESTNET.chainIdHex, chainName: ARC_TESTNET.chainName, rpcUrls: [ARC_TESTNET.rpcUrl], blockExplorerUrls: [ARC_TESTNET.explorer], nativeCurrency: ARC_TESTNET.currency }],
        });
      }
    }
  }, []);

  const connectWallet = useCallback(async () => {
    if (!window.ethereum) return;
    setIsConnecting(true);
    try {
      const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });
      const bp = new ethers.BrowserProvider(window.ethereum);
      const s = await bp.getSigner();
      const net = await bp.getNetwork();
      setAccount(accounts[0]); setProvider(bp); setSigner(s); setChainId(Number(net.chainId));
    } catch {} finally { setIsConnecting(false); }
  }, []);

  const disconnect = useCallback(() => { setAccount(null); setProvider(null); setSigner(null); setChainId(null); }, []);

  const getFactory = useCallback(() => signer ? new ethers.Contract(CONTRACTS.FACTORY, StakingFactoryABI, signer) : null, [signer]);
  const getUSDC = useCallback(() => signer ? new ethers.Contract(CONTRACTS.USDC, MockUSDCABI, signer) : null, [signer]);

  useEffect(() => {
    if (!window.ethereum) return;
    const onAcc = (a) => { if (!a.length) disconnect(); else { setAccount(a[0]); const bp = new ethers.BrowserProvider(window.ethereum); setProvider(bp); bp.getSigner().then(setSigner); } };
    const onChain = (c) => { setChainId(Number(c)); const bp = new ethers.BrowserProvider(window.ethereum); setProvider(bp); bp.getSigner().then(setSigner); };
    window.ethereum.on('accountsChanged', onAcc);
    window.ethereum.on('chainChanged', onChain);
    return () => { window.ethereum.removeListener('accountsChanged', onAcc); window.ethereum.removeListener('chainChanged', onChain); };
  }, [disconnect]);

  useEffect(() => { if (window.ethereum) window.ethereum.request({ method: 'eth_accounts' }).then(a => { if (a.length) connectWallet(); }); }, [connectWallet]);

  return <Web3Context.Provider value={{ account, provider, signer, chainId, isConnecting, isCorrectChain, connectWallet, disconnect, switchChain, getFactory, getUSDC }}>{children}</Web3Context.Provider>;
}

export function useWeb3() { const c = useContext(Web3Context); if (!c) throw new Error('useWeb3 must be in Web3Provider'); return c; }
