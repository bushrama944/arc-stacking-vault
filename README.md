# ARC Staking Vault

A decentralized staking rewards protocol on **Arc Testnet**. Create staking pools, stake USDC, and earn time-based rewards with configurable APR.

## Features

- Create staking pools with custom APR, min stake, and lock periods
- Stake USDC and earn rewards every second
- Claim rewards anytime or collect on unstake
- Owner can fund reward pools
- Real-time reward tracking (auto-refreshes)
- Full on-chain transaction history
- Mint Test USDC button for easy testing
- Emerald-themed glass UI

## Smart Contracts

| Contract | Description |
|---|---|
| `StakingVault.sol` | Core staking with time-based rewards, lock periods, ReentrancyGuard |
| `StakingFactory.sol` | Factory to deploy & track multiple pools |
| `MockUSDC.sol` | Test token with faucet (10K USDC per call) |

## Deploy on Vercel

1. Push to GitHub
2. Import on Vercel (auto-detects Vite)
3. Add Environment Variables:

| Variable | Value |
|---|---|
| `VITE_FACTORY_ADDRESS` | Your StakingFactory address |
| `VITE_USDC_ADDRESS` | Your MockUSDC address |
| `VITE_CHAIN_ID` | `5042002` |
| `VITE_RPC_URL` | `https://rpc.testnet.arc.network` |
| `VITE_EXPLORER_URL` | `https://testnet.arcscan.io` |

4. Deploy!

## Deploy Contracts via Remix

1. Open [remix.ethereum.org](https://remix.ethereum.org)
2. Create 3 files from `contracts/` folder
3. Compile with Solidity `0.8.20`
4. Connect MetaMask (Arc Testnet)
5. Deploy **MockUSDC** → copy address
6. Deploy **StakingFactory**(MockUSDC_address) → copy address
7. Add both to Vercel env vars → Redeploy

## Tech Stack

React 18 · Vite 5 · Tailwind CSS 3 · Ethers.js v6 · Solidity 0.8.20 · OpenZeppelin · Arc Testnet

## License

MIT
