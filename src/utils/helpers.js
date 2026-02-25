import { USDC_DECIMALS } from './constants';

export function formatUSDC(amount) {
  if (!amount) return '0.00';
  return (Number(amount) / 10 ** USDC_DECIMALS).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function parseUSDC(amount) {
  const num = parseFloat(amount);
  if (isNaN(num) || num <= 0) return BigInt(0);
  return BigInt(Math.round(num * 10 ** USDC_DECIMALS));
}

export function shortenAddress(addr, c = 4) {
  if (!addr) return '';
  return `${addr.slice(0, c + 2)}...${addr.slice(-c)}`;
}

export function formatDate(ts) {
  if (!ts) return '—';
  return new Date(Number(ts) * 1000).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}

export function formatDateTime(ts) {
  if (!ts) return '—';
  return new Date(Number(ts) * 1000).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export function formatAPR(basisPoints) {
  return (Number(basisPoints) / 100).toFixed(2) + '%';
}

export function formatDuration(seconds) {
  const s = Number(seconds);
  if (s === 0) return 'No Lock';
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  if (d > 0) return `${d}d ${h}h`;
  const m = Math.floor((s % 3600) / 60);
  return `${h}h ${m}m`;
}

export function timeUntil(timestamp) {
  const diff = Number(timestamp) * 1000 - Date.now();
  if (diff <= 0) return 'Unlocked';
  const d = Math.floor(diff / 86400000);
  const h = Math.floor((diff % 86400000) / 3600000);
  return d > 0 ? `${d}d ${h}h` : `${h}h ${Math.floor((diff % 3600000) / 60000)}m`;
}

export function parseError(error) {
  const msg = error?.reason || error?.message || String(error);
  const m = msg.match(/reason="([^"]+)"/) || msg.match(/StakingVault: (.+)/) || msg.match(/StakingFactory: (.+)/);
  if (m) return m[1];
  if (msg.includes('user rejected')) return 'Transaction rejected by user';
  if (msg.includes('insufficient funds')) return 'Insufficient funds';
  return msg.length > 120 ? msg.slice(0, 120) + '…' : msg;
}
