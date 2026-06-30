# StellarPulse

**Orange Belt Level 3** — Production-ready decentralized crowdfunding dApp on Stellar (Soroban).

StellarPulse lets creators launch funding campaigns on-chain. Contributors deposit through an Escrow Vault that communicates with a Campaign Registry via inter-contract calls. The frontend streams live Soroban events and supports Freighter wallet integration.

![Stellar Testnet](https://img.shields.io/badge/network-testnet-blue)
![Rust](https://img.shields.io/badge/contracts-Rust%2FSoroban-orange)
![React](https://img.shields.io/badge/frontend-React%20%2B%20TypeScript-61dafb)

## Live Demo

| Resource | Link |
|----------|------|
| **Live App** | _Deploy to Vercel — see [Deployment](#deployment)_ |
| **Demo Video** | _Add 1–2 min walkthrough link after recording_ |
| **Registry Contract** | [`CCTCWVULMHJDM7QBM7FPVR7EP37NK5UMTUPFYMPAQZBU6M2XOPLPJHRO`](https://stellar.expert/explorer/testnet/contract/CCTCWVULMHJDM7QBM7FPVR7EP37NK5UMTUPFYMPAQZBU6M2XOPLPJHRO) |
| **Escrow Contract** | [`CCSKWZGQBVFCHBV2XDSXB7UIFLFJZRGXFE6A5E3RGVNENBUH4TJVQUAV`](https://stellar.expert/explorer/testnet/contract/CCSKWZGQBVFCHBV2XDSXB7UIFLFJZRGXFE6A5E3RGVNENBUH4TJVQUAV) |
| **Sample Tx Hash** | [`18bbd62a...`](https://stellar.expert/explorer/testnet/tx/18bbd62a034c54d4db83a17b3f25f78d9f259aef2ae520159d849f445dc69cda) |

## Architecture

```
┌─────────────────┐     inter-contract      ┌──────────────────┐
│   EscrowVault   │ ───────────────────────▶│ CampaignRegistry │
│  (contributions)│   record_contribution   │  (campaign data) │
└────────┬────────┘                         └────────┬─────────┘
         │                                           │
         └─────────────── Soroban Events ────────────┘
                              │
                    ┌─────────▼─────────┐
                    │  React Frontend   │
                    │  Freighter + RPC  │
                    └───────────────────┘
```

### Smart Contracts

| Contract | Purpose |
|----------|---------|
| `campaign_registry` | Create/manage campaigns, emit events, authorize escrow |
| `escrow_vault` | Accept contributions, call registry via `CampaignRegistryClient` |
| `interfaces` | Shared types + contract client trait (no WASM linking conflicts) |

### Frontend

- React 19 + TypeScript + Vite
- Freighter wallet connect/sign
- Soroban RPC event polling (8s interval)
- Mobile-responsive layout
- Error banners, loading states, transaction feedback

## Requirements Checklist

| Requirement | Status |
|-------------|--------|
| Advanced smart contracts | ✅ Registry + Escrow with state, auth, events |
| Inter-contract communication | ✅ Escrow → Registry `record_contribution` |
| Event streaming & real-time updates | ✅ RPC `getEvents` polling + live feed |
| CI/CD pipeline | ✅ GitHub Actions (`.github/workflows/ci.yml`) |
| Contract deployment workflow | ✅ `npm run deploy` script |
| Mobile responsive frontend | ✅ CSS grid + `@media (max-width: 768px)` |
| Error handling & loading states | ✅ Banners, spinners, disabled buttons |
| Contract tests (3+) | ✅ 7 tests (4 registry + 3 escrow) |
| Frontend tests (3+) | ✅ 5 vitest tests |
| README documentation | ✅ This file |
| 10+ meaningful commits | ✅ Git history |
| Live demo link | ⏳ Deploy to Vercel |
| Contract deployment address | ✅ Testnet deployed |
| Transaction hash | ✅ `18bbd62a034c54d4db83a17b3f25f78d9f259aef2ae520159d849f445dc69cda` |
| Screenshots | 📁 See `docs/screenshots/` |
| Demo video | ⏳ Record 1–2 min walkthrough |

## Quick Start

### Prerequisites

- [Rust](https://rustup.rs/) (1.84+)
- [Stellar CLI](https://developers.stellar.org/docs/tools/cli) (`stellar`)
- [Node.js](https://nodejs.org/) 20+
- [Freighter Wallet](https://www.freighter.app/) (browser extension)

### Install

```bash
git clone https://github.com/YOUR_USERNAME/stellar-pulse.git
cd stellar-pulse

# Install frontend deps
cd frontend && npm install && cd ..
```

### Run Tests

```bash
# All tests (7 contract + 5 frontend)
npm test

# Contract only
cargo test

# Frontend only
npm run test:frontend
```

Expected contract output:
```
running 4 tests ... ok (campaign_registry)
running 3 tests ... ok (escrow_vault)
```

### Build

```bash
npm run build
```

### Local Development

```bash
npm run dev
# Opens http://localhost:5173
```

### Deploy Contracts (Testnet)

```bash
# Generate and fund deployer key (one-time)
stellar keys generate deployer --network testnet --fund
stellar network use testnet

# Deploy + initialize + sample interaction
npm run deploy
```

This updates `frontend/public/contracts.json` and writes `deployment.json`.

### Deploy Frontend (Vercel)

```bash
cd frontend
npx vercel --prod
```

Set root directory to `frontend` in Vercel project settings.

## Project Structure

```
stellar-pulse/
├── contracts/
│   ├── campaign_registry/   # Campaign CRUD + events
│   ├── escrow_vault/        # Contributions + inter-contract calls
│   └── interfaces/          # Shared types & client trait
├── frontend/                # React dApp
├── scripts/deploy.mjs         # Testnet deployment automation
├── .github/workflows/ci.yml   # CI/CD pipeline
├── docs/                      # Submission docs & screenshots
└── deployment.json            # Generated after deploy
```

## Contract API

### CampaignRegistry

- `initialize(admin, escrow)` — one-time setup
- `create_campaign(creator, title, description, goal)` → campaign ID
- `get_campaign(id)` → Campaign struct
- `record_contribution(campaign_id, contributor, amount)` — escrow-only
- `close_campaign(campaign_id, caller)` — creator or admin

### EscrowVault

- `initialize(admin, registry)` — one-time setup
- `contribute(contributor, campaign_id, amount)` → updated raised amount
- `get_total_deposited()` → total across all campaigns
- `get_campaign_raised(campaign_id)` → raised for one campaign

## Submission (June Challenge)

See [docs/SUBMISSION.md](docs/SUBMISSION.md) for the complete submission field values.

## License

MIT
