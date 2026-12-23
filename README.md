# Chain Route Compare

**Live demo:** https://quixilver777.github.io/chain-route-compare/

A free, static, zero-dependency web tool that compares **live** cross-chain bridge and same-chain swap quotes side by side: net output, USD value, fees, estimated arrival time, and how much the best route saves versus the worst.

Supported chains: Ethereum, Optimism, Polygon, Base, Arbitrum, Solana. Tokens: USDC, ETH (WETH on Polygon), SOL.

## Quote sources (all public, no API key, CORS-enabled)

| Provider | Used for | Endpoint |
| --- | --- | --- |
| LI.FI | bridges + swaps (returns up to 6 routes) | `POST https://li.quest/v1/advanced/routes` |
| deBridge DLN | bridges | `GET https://dln.debridge.finance/v1.0/dln/order/create-tx?...&prependOperatingExpenses=false` |
| Relay | bridges + swaps | `POST https://api.relay.link/quote` (keyless tier is throttled since Dec 11, 2026; the row is skipped with a note when limited) |
| Across | same-asset EVM bridges | `GET https://app.across.to/api/suggested-fees` |
| CoW Swap | same-chain swaps on Ethereum, Base, Arbitrum, Polygon | `POST https://api.cow.fi/{network}/api/v1/quote` |
| Jupiter | Solana swaps | `GET https://lite-api.jup.ag/swap/v1/quote` |
| HelmSwap | same-chain swaps on Solana, Base, Ethereum | `GET https://helmswap.com/api/v1/quote` |

Every number on the page comes from a live response in the visitor's browser. Nothing is cached or hardcoded. If a provider fails, it is listed under the table as "No quote from …" instead of being filled in.

Notes on fairness:
- LI.FI routes are quoted through the LI.FI API, which adds LI.FI's fixed fee (0.25% on the routes tested). The Jumper app may price differently; each LI.FI row says so.
- deBridge is queried with a fixed input amount (`prependOperatingExpenses=false`) so its output is comparable with the others.
- Quotes exclude the gas the user pays from their own wallet. CoW Swap and Across quote WETH in place of native ETH where required.

## Affiliate disclosure

The HelmSwap rows link with a referral tag (`?ref=<wallet>`), a format documented on https://helmswap.com/referrals and https://helmswap.com/callers. HelmSwap pays the referrer 30%–50% of its own disclosed interface fee, inside the same transaction, at no extra cost to the trader. All other outbound links are neutral. Routes are ranked only by live net output, never by referral status.

## Develop

```bash
npm test          # unit tests (node:test)
npm run smoke     # live smoke test against the real provider APIs
npm run serve     # http://localhost:8080
```

Shareable links: `?fromChain=base&fromToken=USDC&toChain=arbitrum&toToken=USDC&amount=1000`

## License

MIT
