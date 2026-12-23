import { test } from "node:test";
import assert from "node:assert/strict";
import {
  parseUnits, formatUnits, validateRequest, rankQuotes, formatEta, applicableProviders,
  helmLink, jumperLink, debridgeLink, relayLink, compareRoutes, PROVIDERS, REFERRAL, CHAINS, TOKENS,
} from "../src/core.js";

test("parseUnits handles decimals and rejects junk", () => {
  assert.equal(parseUnits("1000", 6), 1000000000n);
  assert.equal(parseUnits("0.5", 18), 500000000000000000n);
  assert.equal(parseUnits(".25", 6), 250000n);
  assert.throws(() => parseUnits("abc", 6));
  assert.throws(() => parseUnits("0", 6));
  assert.throws(() => parseUnits("-1", 6));
  assert.throws(() => parseUnits("1.1234567", 6));
});

test("formatUnits formats with thousands separators and trims zeros", () => {
  assert.equal(formatUnits(1234567890n, 6), "1,234.56789");
  assert.equal(formatUnits(1000000n, 6), "1");
  assert.equal(formatUnits(999200162n, 6, 2), "999.2");
});

test("validateRequest enforces chain/token combos", () => {
  assert.equal(validateRequest({ fromChain: "base", fromToken: "USDC", toChain: "arbitrum", toToken: "USDC", amount: "100" }).ok, true);
  assert.equal(validateRequest({ fromChain: "base", fromToken: "SOL", toChain: "arbitrum", toToken: "USDC", amount: "100" }).ok, false);
  assert.equal(validateRequest({ fromChain: "base", fromToken: "USDC", toChain: "base", toToken: "USDC", amount: "100" }).ok, false);
  assert.equal(validateRequest({ fromChain: "solana", fromToken: "SOL", toChain: "base", toToken: "ETH", amount: "1" }).ok, true);
  assert.equal(validateRequest({ fromChain: "base", fromToken: "USDC", toChain: "base", toToken: "ETH", amount: "x" }).ok, false);
});

test("rankQuotes sorts by net output and computes savings", () => {
  const r = rankQuotes([
    { provider: "A", outAmount: 990n },
    { provider: "B", outAmount: "1000" },
    { provider: "C", outAmount: 900n },
  ]);
  assert.deepEqual(r.map((q) => q.provider), ["B", "A", "C"]);
  assert.equal(r[0].rank, 1);
  assert.equal(r[1].diffToBest, 10n);
  assert.equal(r[0].vsWorstPct, 11.1111);
  assert.equal(r[2].vsBestPct, 10);
  assert.deepEqual(rankQuotes([]), []);
});

test("formatEta", () => {
  assert.equal(formatEta(null), "—");
  assert.equal(formatEta(0), "<1s");
  assert.equal(formatEta(45), "45s");
  assert.equal(formatEta(600), "10 min");
});

test("provider applicability: bridges vs same-chain swaps", () => {
  const bridge = applicableProviders({ fromChain: "base", fromToken: "USDC", toChain: "arbitrum", toToken: "USDC" }).map((p) => p.id);
  assert.deepEqual(bridge.sort(), ["across", "debridge", "lifi", "relay"]);
  const toSol = applicableProviders({ fromChain: "base", fromToken: "USDC", toChain: "solana", toToken: "USDC" }).map((p) => p.id);
  assert.ok(!toSol.includes("across"), "Across has no Solana route here");
  const solSwap = applicableProviders({ fromChain: "solana", fromToken: "SOL", toChain: "solana", toToken: "USDC" }).map((p) => p.id);
  assert.ok(solSwap.includes("jupiter") && solSwap.includes("helmswap"));
  assert.ok(!solSwap.includes("debridge"));
  const opSwap = applicableProviders({ fromChain: "optimism", fromToken: "ETH", toChain: "optimism", toToken: "USDC" }).map((p) => p.id);
  assert.ok(!opSwap.includes("cow") && !opSwap.includes("helmswap"));
});

test("HelmSwap referral links use the verified ?ref= format and the right wallet family", () => {
  const evm = helmLink({ fromChain: "base", fromToken: "ETH", toChain: "base", toToken: "USDC" });
  assert.equal(evm, `https://helmswap.com/t/base/${TOKENS.base.USDC.address}?ref=${REFERRAL.evm}`);
  const evmNativeOut = helmLink({ fromChain: "base", fromToken: "USDC", toChain: "base", toToken: "ETH" });
  assert.equal(evmNativeOut, `https://helmswap.com/?ref=${REFERRAL.evm}`);
  const sol = helmLink({ fromChain: "solana", fromToken: "SOL", toChain: "solana", toToken: "USDC" });
  assert.equal(sol, `https://helmswap.com/t/solana/${TOKENS.solana.USDC.address}?ref=${REFERRAL.solana}`);
});

test("non-referral links never carry a referral tag", () => {
  const req = { fromChain: "base", fromToken: "USDC", toChain: "arbitrum", toToken: "USDC" };
  for (const link of [jumperLink(req, 1000000000n), debridgeLink(req, 1000000000n), relayLink(req, 1000000000n)]) {
    assert.ok(!/ref=|referral|integrator|affiliate/i.test(link), link);
  }
  assert.match(debridgeLink(req, 1000000000n), /inputChain=8453/);
  assert.match(relayLink(req, 1000000000n), /^https:\/\/relay\.link\/bridge\/arbitrum\?/);
});

test("only HelmSwap quotes are flagged as referral", () => {
  const req = { fromChain: "base", fromToken: "ETH", toChain: "base", toToken: "USDC" };
  const helm = PROVIDERS.find((p) => p.id === "helmswap");
  const q = helm.parse({ ok: true, quote: { netOutAmount: "123", fee: { feeBps: 25 } } }, req);
  assert.equal(q[0].referral, true);
  assert.match(q[0].link, /ref=/);
});

test("parsers normalise provider responses", () => {
  const req = { fromChain: "base", fromToken: "USDC", toChain: "arbitrum", toToken: "USDC" };
  const lifi = PROVIDERS.find((p) => p.id === "lifi").parse({ routes: [{ fromAmount: "1000000000", toAmount: "997500000", toAmountUSD: "997.07", toToken: { decimals: 6, symbol: "USDC" }, steps: [{ tool: "across", estimate: { executionDuration: 3, feeCosts: [{ name: "LIFI Fixed Fee", amountUSD: "2.5" }] } }] }] }, req, 1000000000n);
  assert.equal(lifi[0].outAmount, 997500000n);
  assert.equal(lifi[0].feeUsd, 2.5);
  assert.match(lifi[0].note, /fixed fee/);
  const dln = PROVIDERS.find((p) => p.id === "debridge").parse({ estimation: { srcChainTokenIn: { approximateUsdValue: 1000 }, dstChainTokenOut: { amount: "999011300", decimals: 6, approximateUsdValue: 999.01 } }, order: { approximateFulfillmentDelay: 1 } }, req, 1000000000n);
  assert.equal(dln[0].outAmount, 999011300n);
  assert.ok(Math.abs(dln[0].feeUsd - 0.99) < 1e-6);
  const relay = PROVIDERS.find((p) => p.id === "relay").parse({ details: { currencyOut: { amount: "999878163", amountUsd: "999.62", currency: { decimals: 6, symbol: "USDC" } }, timeEstimate: 1 }, fees: { relayer: { amountUsd: "0.12" } } }, req, 1000000000n);
  assert.equal(relay[0].outAmount, 999878163n);
  const across = PROVIDERS.find((p) => p.id === "across").parse({ outputAmount: "999894556", totalRelayFee: { total: "105444" }, estimatedFillTimeSec: 0 }, req, 1000000000n);
  assert.equal(across[0].outAmount, 999894556n);
  assert.throws(() => PROVIDERS.find((p) => p.id === "relay").parse({ message: "bad" }, req, 1n));
});

test("deBridge requests fixed input (prependOperatingExpenses=false) and provider-specific Solana ids", () => {
  const d = PROVIDERS.find((p) => p.id === "debridge");
  const b = d.build({ fromChain: "solana", fromToken: "USDC", toChain: "base", toToken: "USDC" }, 5n);
  assert.match(b.url, /prependOperatingExpenses=false/);
  assert.match(b.url, /srcChainId=7565164/);
  const r = PROVIDERS.find((p) => p.id === "relay").build({ fromChain: "base", fromToken: "USDC", toChain: "solana", toToken: "USDC" }, 5n);
  const body = JSON.parse(r.init.body);
  assert.equal(body.destinationChainId, 792703809);
  assert.equal(body.recipient, REFERRAL.solana);
  const l = PROVIDERS.find((p) => p.id === "lifi").build({ fromChain: "solana", fromToken: "SOL", toChain: "base", toToken: "ETH" }, 5n);
  assert.equal(JSON.parse(l.init.body).fromChainId, 1151111081099710);
});

test("compareRoutes aggregates successes and failures without inventing quotes", async () => {
  const fake = async (url) => {
    const u = String(url);
    const reply = (obj, status = 200) => ({ ok: status < 400, status, text: async () => JSON.stringify(obj) });
    if (u.includes("li.quest")) return reply({ routes: [{ fromAmount: "1000000000", toAmount: "997000000", toToken: { decimals: 6, symbol: "USDC" }, steps: [] }] });
    if (u.includes("debridge")) return reply({ estimation: { dstChainTokenOut: { amount: "999000000", decimals: 6 } } });
    if (u.includes("relay.link")) return reply({ message: "No routes found" }, 400);
    if (u.includes("across")) return reply({ outputAmount: "999800000" });
    return reply({}, 404);
  };
  const res = await compareRoutes({ fromChain: "base", fromToken: "USDC", toChain: "arbitrum", toToken: "USDC", amount: "1000" }, { fetchImpl: fake });
  assert.deepEqual(res.quotes.map((q) => q.provider), ["Across", "deBridge", "LI.FI"]);
  assert.equal(res.errors.length, 1);
  assert.equal(res.errors[0].provider, "Relay");
  await assert.rejects(() => compareRoutes({ fromChain: "base", fromToken: "USDC", toChain: "base", toToken: "USDC", amount: "1" }, { fetchImpl: fake }));
});

test("chain metadata is complete", () => {
  for (const k of Object.keys(CHAINS)) assert.ok(TOKENS[k], k);
});
