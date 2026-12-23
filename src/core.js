// Chain Route Compare — pure logic shared by the browser UI, unit tests and the live smoke test.
// No hardcoded quotes: every number shown comes from a live provider response.

export const REFERRAL = Object.freeze({
  evm: "0xa8BE97662353949449c70C8D9d120746f9A25e69",
  solana: "DLxry6LV4nH6VRa6tiYvoKNReknymKzbmKtTnQX7oiAP",
});

const NATIVE_EVM = "0x0000000000000000000000000000000000000000";
const SOL_NATIVE = "So11111111111111111111111111111111111111112";

// Chain ids per provider. deBridge uses 7565164 for Solana, Relay 792703809, LI.FI 1151111081099710.
export const CHAINS = Object.freeze({
  ethereum: { key: "ethereum", name: "Ethereum", evm: 1, lifi: 1, dln: 1, relay: 1, relaySlug: "ethereum", acrossSlug: "ethereum", native: "ETH", cow: "mainnet", helm: "ethereum" },
  optimism: { key: "optimism", name: "Optimism", evm: 10, lifi: 10, dln: 10, relay: 10, relaySlug: "optimism", acrossSlug: "optimism", native: "ETH", cow: null, helm: null },
  polygon: { key: "polygon", name: "Polygon", evm: 137, lifi: 137, dln: 137, relay: 137, relaySlug: "polygon", acrossSlug: "polygon", native: "POL", cow: "polygon", helm: null },
  base: { key: "base", name: "Base", evm: 8453, lifi: 8453, dln: 8453, relay: 8453, relaySlug: "base", acrossSlug: "base", native: "ETH", cow: "base", helm: "base" },
  arbitrum: { key: "arbitrum", name: "Arbitrum", evm: 42161, lifi: 42161, dln: 42161, relay: 42161, relaySlug: "arbitrum", acrossSlug: "arbitrum", native: "ETH", cow: "arbitrum_one", helm: null },
  solana: { key: "solana", name: "Solana", evm: null, lifi: 1151111081099710, dln: 7565164, relay: 792703809, relaySlug: "solana", acrossSlug: null, native: "SOL", cow: null, helm: "solana" },
});

// Token addresses verified against the LI.FI /v1/tokens list (native ETH = 0x0; native SOL = wrapped-SOL mint).
// On Polygon, "ETH" means WETH (Polygon's native coin is POL).
export const TOKENS = Object.freeze({
  ethereum: {
    USDC: { address: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48", decimals: 6, symbol: "USDC" },
    ETH: { address: NATIVE_EVM, decimals: 18, symbol: "ETH", native: true },
  },
  optimism: {
    USDC: { address: "0x0b2C639c533813f4Aa9D7837CAf62653d097Ff85", decimals: 6, symbol: "USDC" },
    ETH: { address: NATIVE_EVM, decimals: 18, symbol: "ETH", native: true },
  },
  polygon: {
    USDC: { address: "0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359", decimals: 6, symbol: "USDC" },
    ETH: { address: "0x7ceB23fD6bC0adD59E62ac25578270cFf1b9f619", decimals: 18, symbol: "WETH" },
  },
  base: {
    USDC: { address: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913", decimals: 6, symbol: "USDC" },
    ETH: { address: NATIVE_EVM, decimals: 18, symbol: "ETH", native: true },
  },
  arbitrum: {
    USDC: { address: "0xaf88d065e77c8cc2239327c5edb3a432268e5831", decimals: 6, symbol: "USDC" },
    ETH: { address: NATIVE_EVM, decimals: 18, symbol: "ETH", native: true },
  },
  solana: {
    USDC: { address: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v", decimals: 6, symbol: "USDC" },
    SOL: { address: SOL_NATIVE, decimals: 9, symbol: "SOL", native: true },
  },
});

export const WETH = Object.freeze({
  ethereum: "0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2",
  optimism: "0x4200000000000000000000000000000000000006",
  polygon: "0x7ceB23fD6bC0adD59E62ac25578270cFf1b9f619",
  base: "0x4200000000000000000000000000000000000006",
  arbitrum: "0x82aF49447D8a07e3bd95BD0d56f35241523fBab1",
});

export function tokensFor(chainKey) {
  const t = TOKENS[chainKey];
  if (!t) throw new Error("Unknown chain: " + chainKey);
  return Object.keys(t);
}

export function getToken(chainKey, sym) {
  const t = TOKENS[chainKey]?.[sym];
  if (!t) throw new Error(`${sym} is not available on ${chainKey}`);
  return t;
}

/** Parse a human decimal amount into integer base units (BigInt). Throws on invalid input. */
export function parseUnits(value, decimals) {
  const s = String(value ?? "").trim();
  if (!/^\d*\.?\d*$/.test(s) || s === "" || s === ".") throw new Error("Enter a positive amount");
  const [whole = "", frac = ""] = s.split(".");
  if (frac.length > decimals) throw new Error(`Too many decimals (max ${decimals})`);
  const units = BigInt((whole || "0") + frac.padEnd(decimals, "0"));
  if (units <= 0n) throw new Error("Enter a positive amount");
  return units;
}

/** Format integer base units as a decimal string with up to maxFrac digits (rounded down). */
export function formatUnits(units, decimals, maxFrac = 6) {
  let u = BigInt(units);
  const neg = u < 0n;
  if (neg) u = -u;
  const base = 10n ** BigInt(decimals);
  const whole = u / base;
  let frac = (u % base).toString().padStart(decimals, "0").slice(0, maxFrac).replace(/0+$/, "");
  const w = whole.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return (neg ? "-" : "") + w + (frac ? "." + frac : "");
}

export function toNumber(units, decimals) {
  return Number(units) / 10 ** decimals;
}

export function isCrossChain(req) {
  return req.fromChain !== req.toChain;
}

export function validateRequest(req) {
  const errors = [];
  if (!CHAINS[req.fromChain]) errors.push("Unknown source chain");
  if (!CHAINS[req.toChain]) errors.push("Unknown destination chain");
  if (CHAINS[req.fromChain] && !TOKENS[req.fromChain][req.fromToken]) errors.push(`${req.fromToken} is not available on ${CHAINS[req.fromChain].name}`);
  if (CHAINS[req.toChain] && !TOKENS[req.toChain][req.toToken]) errors.push(`${req.toToken} is not available on ${CHAINS[req.toChain].name}`);
  if (errors.length === 0 && req.fromChain === req.toChain && req.fromToken === req.toToken) errors.push("Pick two different tokens for a same-chain swap");
  let amountUnits = null;
  if (errors.length === 0 || (CHAINS[req.fromChain] && TOKENS[req.fromChain][req.fromToken])) {
    try {
      amountUnits = parseUnits(req.amount, getToken(req.fromChain, req.fromToken).decimals);
    } catch (e) {
      errors.push(e.message);
    }
  }
  return { ok: errors.length === 0, errors, amountUnits };
}

// ---------- Outbound links ----------

function helmRef(chainKey) {
  return chainKey === "solana" ? REFERRAL.solana : REFERRAL.evm;
}

/** HelmSwap paid referral link (verified format: https://helmswap.com/t/{chain}/{token}?ref={wallet}, or https://helmswap.com/?ref={wallet}). */
export function helmLink(req) {
  const ref = helmRef(req.fromChain);
  const chain = CHAINS[req.fromChain].helm;
  const out = TOKENS[req.fromChain]?.[req.toToken];
  if (chain && out && !out.native) return `https://helmswap.com/t/${chain}/${out.address}?ref=${ref}`;
  return `https://helmswap.com/?ref=${ref}`;
}

export function jumperLink(req, amountUnits) {
  const f = getToken(req.fromChain, req.fromToken), t = getToken(req.toChain, req.toToken);
  const p = new URLSearchParams({
    fromChain: String(CHAINS[req.fromChain].lifi),
    fromToken: f.address,
    toChain: String(CHAINS[req.toChain].lifi),
    toToken: t.address,
    fromAmount: formatUnits(amountUnits, f.decimals, 8).replace(/,/g, ""),
  });
  return "https://jumper.exchange/?" + p.toString();
}

export function debridgeLink(req, amountUnits) {
  const f = getToken(req.fromChain, req.fromToken), t = getToken(req.toChain, req.toToken);
  const p = new URLSearchParams({
    inputChain: String(CHAINS[req.fromChain].dln),
    inputCurrency: f.address,
    outputChain: String(CHAINS[req.toChain].dln),
    outputCurrency: t.address,
    amount: formatUnits(amountUnits, f.decimals, 8).replace(/,/g, ""),
  });
  return "https://app.debridge.com/deswap?" + p.toString();
}

export function relayLink(req, amountUnits) {
  const f = getToken(req.fromChain, req.fromToken), t = getToken(req.toChain, req.toToken);
  const p = new URLSearchParams({
    fromChainId: String(CHAINS[req.fromChain].relay),
    fromCurrency: f.address,
    toCurrency: t.address,
    amount: formatUnits(amountUnits, f.decimals, 8).replace(/,/g, ""),
  });
  return `https://relay.link/bridge/${CHAINS[req.toChain].relaySlug}?` + p.toString();
}

export function acrossLink(req, amountUnits) {
  const f = getToken(req.fromChain, req.fromToken);
  const asset = req.fromToken === "ETH" ? "ETH" : req.fromToken;
  const p = new URLSearchParams({
    from: CHAINS[req.fromChain].acrossSlug ?? "",
    to: CHAINS[req.toChain].acrossSlug ?? "",
    asset,
    amount: formatUnits(amountUnits, f.decimals, 8).replace(/,/g, ""),
  });
  return "https://app.across.to/bridge?" + p.toString();
}

export function cowLink(req) {
  const c = CHAINS[req.fromChain];
  const sell = req.fromToken === "ETH" ? "ETH" : getToken(req.fromChain, req.fromToken).address;
  const buy = req.toToken === "ETH" ? "ETH" : getToken(req.toChain, req.toToken).address;
  return `https://swap.cow.fi/#/${c.evm}/swap/${sell}/${buy}`;
}

export function jupiterLink(req) {
  return `https://jup.ag/swap/${req.fromToken}-${req.toToken}`;
}

// ---------- Provider adapters ----------
// Each adapter: { id, name, supports(req), build(req, units) -> {url, init?}, parse(json, req, units) -> Quote[] }
// Quote: { provider, route, outAmount: bigint, outDecimals, outSymbol, outUsd, feeUsd, etaSec, link, referral, note }

const DUMMY_EVM = "0x0000000000000000000000000000000000000001";
const TIMEOUT_NOTE = "";

function num(x) {
  const n = Number(x);
  return Number.isFinite(n) ? n : null;
}

export const PROVIDERS = [
  {
    id: "lifi",
    name: "LI.FI",
    supports(req) { return true; },
    build(req, units) {
      return {
        url: "https://li.quest/v1/advanced/routes",
        init: {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            fromChainId: CHAINS[req.fromChain].lifi,
            toChainId: CHAINS[req.toChain].lifi,
            fromTokenAddress: getToken(req.fromChain, req.fromToken).address,
            toTokenAddress: getToken(req.toChain, req.toToken).address,
            fromAmount: units.toString(),
            options: { order: "CHEAPEST" },
          }),
        },
      };
    },
    parse(json, req) {
      if (!json || !Array.isArray(json.routes)) throw new Error(json?.message || "no routes");
      const out = getToken(req.toChain, req.toToken);
      return json.routes.slice(0, 6).map((r) => {
        const fees = (r.steps || []).flatMap((s) => s.estimate?.feeCosts || []);
        const feeUsd = fees.reduce((a, f) => a + (num(f.amountUSD) ?? 0), 0);
        const lifiFee = fees.find((f) => /LIFI Fixed Fee/i.test(f.name));
        const eta = (r.steps || []).reduce((a, s) => a + (num(s.estimate?.executionDuration) ?? 0), 0);
        const tools = (r.steps || []).map((s) => s.toolDetails?.name || s.tool).join(" + ");
        return {
          provider: "LI.FI",
          route: "via " + tools,
          outAmount: BigInt(r.toAmount),
          outDecimals: r.toToken?.decimals ?? out.decimals,
          outSymbol: r.toToken?.symbol ?? out.symbol,
          outUsd: num(r.toAmountUSD),
          feeUsd: fees.length ? feeUsd : null,
          etaSec: eta || null,
          link: jumperLink(req, BigInt(r.fromAmount)),
          linkLabel: "Jumper (LI.FI)",
          referral: false,
          note: lifiFee ? `Includes LI.FI API fixed fee $${Number(lifiFee.amountUSD).toFixed(2)} (the Jumper app may price differently)` : "",
        };
      });
    },
  },
  {
    id: "debridge",
    name: "deBridge",
    supports(req) { return isCrossChain(req); },
    build(req, units) {
      const p = new URLSearchParams({
        srcChainId: String(CHAINS[req.fromChain].dln),
        srcChainTokenIn: getToken(req.fromChain, req.fromToken).address,
        srcChainTokenInAmount: units.toString(),
        dstChainId: String(CHAINS[req.toChain].dln),
        dstChainTokenOut: getToken(req.toChain, req.toToken).address,
        dstChainTokenOutAmount: "auto",
        prependOperatingExpenses: "false",
      });
      return { url: "https://dln.debridge.finance/v1.0/dln/order/create-tx?" + p.toString() };
    },
    parse(json, req, units) {
      const e = json?.estimation;
      if (!e?.dstChainTokenOut?.amount) throw new Error(json?.errorMessage || "no quote");
      const out = getToken(req.toChain, req.toToken);
      const inUsd = num(e.srcChainTokenIn?.approximateUsdValue);
      const outUsd = num(e.dstChainTokenOut?.approximateUsdValue);
      return [{
        provider: "deBridge",
        route: "DLN solver order",
        outAmount: BigInt(e.dstChainTokenOut.amount),
        outDecimals: e.dstChainTokenOut.decimals ?? out.decimals,
        outSymbol: out.symbol,
        outUsd,
        feeUsd: inUsd != null && outUsd != null ? Math.max(0, inUsd - outUsd) : null,
        etaSec: num(json.order?.approximateFulfillmentDelay),
        link: debridgeLink(req, units),
        linkLabel: "deBridge",
        referral: false,
        note: "",
      }];
    },
  },
  {
    id: "relay",
    name: "Relay",
    supports(req) { return true; },
    build(req, units) {
      const body = {
        user: req.fromChain === "solana" ? REFERRAL.solana : DUMMY_EVM,
        originChainId: CHAINS[req.fromChain].relay,
        destinationChainId: CHAINS[req.toChain].relay,
        originCurrency: getToken(req.fromChain, req.fromToken).address,
        destinationCurrency: getToken(req.toChain, req.toToken).address,
        amount: units.toString(),
        tradeType: "EXACT_INPUT",
      };
      if (req.fromChain === "solana" && req.toChain !== "solana") body.recipient = DUMMY_EVM;
      if (req.fromChain !== "solana" && req.toChain === "solana") body.recipient = REFERRAL.solana;
      return { url: "https://api.relay.link/quote", init: { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } };
    },
    parse(json, req, units) {
      const d = json?.details;
      if (!d?.currencyOut?.amount) throw new Error(json?.message || "no quote");
      const out = getToken(req.toChain, req.toToken);
      return [{
        provider: "Relay",
        route: isCrossChain(req) ? "Relay bridge" : "Relay swap",
        outAmount: BigInt(d.currencyOut.amount),
        outDecimals: d.currencyOut.currency?.decimals ?? out.decimals,
        outSymbol: d.currencyOut.currency?.symbol ?? out.symbol,
        outUsd: num(d.currencyOut.amountUsd),
        feeUsd: num(json.fees?.relayer?.amountUsd),
        etaSec: num(d.timeEstimate),
        link: relayLink(req, units),
        linkLabel: "Relay",
        referral: false,
        note: "",
      }];
    },
  },
  {
    id: "across",
    name: "Across",
    supports(req) {
      return isCrossChain(req) && req.fromToken === req.toToken && req.fromChain !== "solana" && req.toChain !== "solana";
    },
    build(req, units) {
      const src = getToken(req.fromChain, req.fromToken), dst = getToken(req.toChain, req.toToken);
      const inTok = src.native ? WETH[req.fromChain] : src.address;
      const outTok = dst.native ? WETH[req.toChain] : dst.address;
      const p = new URLSearchParams({
        inputToken: inTok,
        outputToken: outTok,
        originChainId: String(CHAINS[req.fromChain].evm),
        destinationChainId: String(CHAINS[req.toChain].evm),
        amount: units.toString(),
      });
      return { url: "https://app.across.to/api/suggested-fees?" + p.toString() };
    },
    parse(json, req, units) {
      if (!json || json.outputAmount == null) throw new Error(json?.message || "no quote");
      const out = getToken(req.toChain, req.toToken);
      const fee = json.totalRelayFee?.total != null ? BigInt(json.totalRelayFee.total) : null;
      const src = getToken(req.fromChain, req.fromToken);
      return [{
        provider: "Across",
        route: "Across relayer",
        outAmount: BigInt(json.outputAmount),
        outDecimals: out.decimals,
        outSymbol: out.symbol,
        outUsd: null,
        feeUsd: null,
        feeIn: fee != null ? `${formatUnits(fee, src.decimals, 6)} ${src.symbol}` : null,
        etaSec: num(json.estimatedFillTimeSec),
        link: acrossLink(req, units),
        linkLabel: "Across",
        referral: false,
        note: src.native ? "Quoted for WETH (wrap/unwrap may apply for native ETH)" : "",
      }];
    },
  },
  {
    id: "cow",
    name: "CoW Swap",
    supports(req) {
      return !isCrossChain(req) && !!CHAINS[req.fromChain].cow;
    },
    build(req, units) {
      const c = req.fromChain;
      const sell = getToken(c, req.fromToken), buy = getToken(c, req.toToken);
      return {
        url: `https://api.cow.fi/${CHAINS[c].cow}/api/v1/quote`,
        init: {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            sellToken: sell.native ? WETH[c] : sell.address,
            buyToken: buy.native ? WETH[c] : buy.address,
            from: DUMMY_EVM,
            sellAmountBeforeFee: units.toString(),
            kind: "sell",
          }),
        },
      };
    },
    parse(json, req) {
      const q = json?.quote;
      if (!q?.buyAmount) throw new Error(json?.description || "no quote");
      const out = getToken(req.toChain, req.toToken);
      const sell = getToken(req.fromChain, req.fromToken);
      return [{
        provider: "CoW Swap",
        route: "CoW Protocol batch auction",
        outAmount: BigInt(q.buyAmount),
        outDecimals: out.decimals,
        outSymbol: out.symbol,
        outUsd: null,
        feeUsd: null,
        feeIn: q.feeAmount != null ? `${formatUnits(BigInt(q.feeAmount), sell.decimals, 8)} ${sell.symbol}` : null,
        etaSec: null,
        link: cowLink(req),
        linkLabel: "CoW Swap",
        referral: false,
        note: sell.native || out.native ? "Quoted with WETH in place of native ETH" : "",
      }];
    },
  },
  {
    id: "jupiter",
    name: "Jupiter",
    supports(req) { return req.fromChain === "solana" && req.toChain === "solana"; },
    build(req, units) {
      const p = new URLSearchParams({
        inputMint: getToken("solana", req.fromToken).address,
        outputMint: getToken("solana", req.toToken).address,
        amount: units.toString(),
        slippageBps: "50",
      });
      return { url: "https://lite-api.jup.ag/swap/v1/quote?" + p.toString() };
    },
    parse(json, req) {
      if (!json?.outAmount) throw new Error(json?.error || "no quote");
      const out = getToken("solana", req.toToken);
      const labels = (json.routePlan || []).map((r) => r.swapInfo?.label).filter(Boolean);
      return [{
        provider: "Jupiter",
        route: labels.length ? labels.join(" + ") : "Jupiter route",
        outAmount: BigInt(json.outAmount),
        outDecimals: out.decimals,
        outSymbol: out.symbol,
        outUsd: num(json.swapUsdValue),
        feeUsd: null,
        etaSec: null,
        link: jupiterLink(req),
        linkLabel: "Jupiter",
        referral: false,
        note: "",
      }];
    },
  },
  {
    id: "helmswap",
    name: "HelmSwap",
    supports(req) {
      return !isCrossChain(req) && !!CHAINS[req.fromChain].helm;
    },
    build(req, units) {
      const c = req.fromChain;
      if (c === "solana") {
        const p = new URLSearchParams({ chain: "solana", inputMint: getToken(c, req.fromToken).address, outputMint: getToken(c, req.toToken).address, amount: units.toString() });
        return { url: "https://helmswap.com/api/v1/quote?" + p.toString() };
      }
      const sell = getToken(c, req.fromToken), buy = getToken(c, req.toToken);
      const p = new URLSearchParams({
        chainId: String(CHAINS[c].evm),
        tokenIn: sell.native ? "ETH" : sell.address,
        tokenOut: buy.native ? "ETH" : buy.address,
        amountIn: units.toString(),
      });
      return { url: "https://helmswap.com/api/v1/quote?" + p.toString() };
    },
    parse(json, req) {
      const q = json?.quote;
      if (!json?.ok || !q?.netOutAmount) throw new Error(json?.error || json?.message || "no quote");
      const out = getToken(req.toChain, req.toToken);
      const feeBps = q.fee?.feeBps ?? q.pairFee?.feeBps;
      return [{
        provider: "HelmSwap",
        route: q.routeLabel || "HelmSwap route",
        outAmount: BigInt(q.netOutAmount),
        outDecimals: out.decimals,
        outSymbol: out.symbol,
        outUsd: null,
        feeUsd: null,
        feeIn: feeBps != null ? `${feeBps} bps interface fee` : null,
        etaSec: null,
        link: helmLink(req),
        linkLabel: "HelmSwap (referral link)",
        referral: true,
        note: "",
      }];
    },
  },
];

export function applicableProviders(req) {
  return PROVIDERS.filter((p) => p.supports(req));
}

/** Rank quotes by net output (descending) and compute savings vs best/worst. */
export function rankQuotes(quotes) {
  const ok = quotes.filter((q) => q && q.outAmount != null).map((q) => ({ ...q, outAmount: BigInt(q.outAmount) }));
  ok.sort((a, b) => (b.outAmount > a.outAmount ? 1 : b.outAmount < a.outAmount ? -1 : 0));
  if (ok.length === 0) return [];
  const best = ok[0].outAmount, worst = ok[ok.length - 1].outAmount;
  return ok.map((q, i) => ({
    ...q,
    rank: i + 1,
    vsBestPct: best > 0n ? Number(((best - q.outAmount) * 1000000n) / best) / 10000 : 0,
    vsWorstPct: worst > 0n ? Number(((q.outAmount - worst) * 1000000n) / worst) / 10000 : 0,
    diffToBest: best - q.outAmount,
  }));
}

export function formatEta(sec) {
  if (sec == null || !Number.isFinite(sec)) return "—";
  if (sec < 1) return "<1s";
  if (sec < 90) return Math.round(sec) + "s";
  if (sec < 5400) return Math.round(sec / 60) + " min";
  return (sec / 3600).toFixed(1) + " h";
}

async function fetchJson(url, init, fetchImpl, timeoutMs) {
  const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
  const timer = ctrl ? setTimeout(() => ctrl.abort(), timeoutMs) : null;
  try {
    const res = await fetchImpl(url, { ...(init || {}), signal: ctrl?.signal });
    const text = await res.text();
    let json;
    try { json = JSON.parse(text); } catch { throw new Error("HTTP " + res.status + " (non-JSON)"); }
    if (!res.ok && !(json && (json.routes || json.estimation || json.details || json.quote))) {
      throw new Error(json?.message || json?.errorMessage || json?.description || json?.error || "HTTP " + res.status);
    }
    return json;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

/**
 * Fetch live quotes from every applicable provider in parallel.
 * Returns { quotes: ranked[], errors: [{provider, message}], fetchedAt }.
 */
export async function compareRoutes(req, { fetchImpl = globalThis.fetch, timeoutMs = 20000 } = {}) {
  const v = validateRequest(req);
  if (!v.ok) throw new Error(v.errors.join("; "));
  const units = v.amountUnits;
  const providers = applicableProviders(req);
  const settled = await Promise.all(providers.map(async (p) => {
    try {
      const { url, init } = p.build(req, units);
      const json = await fetchJson(url, init, fetchImpl, timeoutMs);
      return { provider: p.name, quotes: p.parse(json, req, units) };
    } catch (e) {
      return { provider: p.name, error: e?.name === "AbortError" ? "timed out" : String(e?.message || e) };
    }
  }));
  const quotes = settled.flatMap((s) => s.quotes || []);
  const errors = settled.filter((s) => s.error).map((s) => ({ provider: s.provider, message: s.error }));
  return { quotes: rankQuotes(quotes), errors, fetchedAt: new Date().toISOString(), amountUnits: units };
}
