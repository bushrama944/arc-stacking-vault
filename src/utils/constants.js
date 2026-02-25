import deployedAddresses from '../abi/deployed-addresses.json';

export const ARC_TESTNET = {
  chainId: import.meta.env.VITE_CHAIN_ID || '5042002',
  chainIdHex: '0x' + Number(import.meta.env.VITE_CHAIN_ID || 5042002).toString(16),
  chainName: 'Arc Network Testnet',
  rpcUrl: import.meta.env.VITE_RPC_URL || 'https://rpc.testnet.arc.network',
  explorer: import.meta.env.VITE_EXPLORER_URL || 'https://testnet.arcscan.io',
  currency: { name: 'USDC', symbol: 'USDC', decimals: 18 },
};

const factoryAddr = import.meta.env.VITE_FACTORY_ADDRESS || deployedAddresses.StakingFactory;
const usdcAddr = import.meta.env.VITE_USDC_ADDRESS || deployedAddresses.MockUSDC;

export const CONTRACTS = { FACTORY: factoryAddr, USDC: usdcAddr };
export const USDC_DECIMALS = 6;
