# Orange Belt Level 3 — Submission Guide

Use this document when filling out the June Challenge submission form.

## GitHub Repository

```
https://github.com/YOUR_USERNAME/stellar-pulse
```

Replace `YOUR_USERNAME` after pushing to your account.

## Live Demo Link

After deploying frontend to Vercel:

```
https://stellar-pulse.vercel.app
```

(or your custom Vercel URL)

## Contract Deployment Addresses

Deployed on Stellar Testnet (see `deployment.json`):

| Contract | Address |
|----------|---------|
| Campaign Registry | `CCTCWVULMHJDM7QBM7FPVR7EP37NK5UMTUPFYMPAQZBU6M2XOPLPJHRO` |
| Escrow Vault | `CCSKWZGQBVFCHBV2XDSXB7UIFLFJZRGXFE6A5E3RGVNENBUH4TJVQUAV` |

Explorer links:
- Registry: https://stellar.expert/explorer/testnet/contract/CCTCWVULMHJDM7QBM7FPVR7EP37NK5UMTUPFYMPAQZBU6M2XOPLPJHRO
- Escrow: https://stellar.expert/explorer/testnet/contract/CCSKWZGQBVFCHBV2XDSXB7UIFLFJZRGXFE6A5E3RGVNENBUH4TJVQUAV

## Transaction Hash

Sample inter-contract contribution transaction:

```
18bbd62a034c54d4db83a17b3f25f78d9f259aef2ae520159d849f445dc69cda
```

Explorer: https://stellar.expert/explorer/testnet/tx/18bbd62a034c54d4db83a17b3f25f78d9f259aef2ae520159d849f445dc69cda

## Screenshots Required

Save screenshots to `docs/screenshots/`:

1. **Mobile responsive UI** — Browser dev tools → iPhone viewport → capture campaigns page
2. **CI/CD pipeline running** — GitHub Actions tab showing green checks
3. **Test output (3+ passing)** — Terminal showing `cargo test` + `npm test` results

## Demo Video (1–2 minutes)

Suggested script:
1. Show README and architecture (10s)
2. Connect Freighter wallet (15s)
3. Create a campaign on testnet (20s)
4. Contribute and show live event feed update (20s)
5. Show CI passing on GitHub (15s)
6. Show mobile responsive layout (15s)

Upload to YouTube/Loom and paste link in submission form.

## Features Demonstrated

- **Inter-contract communication**: EscrowVault.contribute → CampaignRegistry.record_contribution
- **Event streaming**: Soroban RPC getEvents polled every 8 seconds
- **Production architecture**: Interface crate, CI/CD, deployment automation, error handling
- **Testing**: 7 contract tests + 5 frontend tests
