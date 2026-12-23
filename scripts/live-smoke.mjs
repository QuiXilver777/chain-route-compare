// Live smoke test: hits the real provider APIs (no mocks) and prints the ranked comparison.
import { compareRoutes, formatUnits } from "../src/core.js";

const cases = [
  { fromChain: "base", fromToken: "USDC", toChain: "arbitrum", toToken: "USDC", amount: "1000" },
  { fromChain: "ethereum", fromToken: "ETH", toChain: "base", toToken: "ETH", amount: "1" },
  { fromChain: "base", fromToken: "USDC", toChain: "solana", toToken: "USDC", amount: "500" },
  { fromChain: "solana", fromToken: "USDC", toChain: "base", toToken: "USDC", amount: "500" },
  { fromChain: "solana", fromToken: "SOL", toChain: "solana", toToken: "USDC", amount: "10" },
  { fromChain: "base", fromToken: "ETH", toChain: "base", toToken: "USDC", amount: "1" },
  { fromChain: "polygon", fromToken: "USDC", toChain: "optimism", toToken: "USDC", amount: "250" },
];

let failures = 0;
for (const c of cases) {
  const res = await compareRoutes(c);
  console.log(`\n== ${c.amount} ${c.fromToken} ${c.fromChain} -> ${c.toToken} ${c.toChain}  (${res.quotes.length} quotes)`);
  for (const q of res.quotes) {
    console.log(`  #${q.rank} ${q.provider.padEnd(9)} ${(q.route || "").slice(0, 34).padEnd(34)} ${formatUnits(q.outAmount, q.outDecimals, 6).padStart(14)} ${q.outSymbol.padEnd(5)} usd=${q.outUsd ?? "-"} fee=${q.feeUsd ?? q.feeIn ?? "-"} eta=${q.etaSec ?? "-"} ref=${q.referral}`);
  }
  for (const e of res.errors) console.log(`  (no quote) ${e.provider}: ${e.message}`);
  if (res.quotes.length < 2) { failures++; console.log("  FAIL: fewer than 2 live quotes"); }
}
console.log(failures ? `\nSMOKE FAIL (${failures})` : "\nSMOKE OK");
process.exit(failures ? 1 : 0);
