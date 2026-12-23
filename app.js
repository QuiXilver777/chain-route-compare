import { CHAINS, tokensFor, compareRoutes, formatUnits, formatEta, validateRequest } from "./src/core.js";

const $ = (id) => document.getElementById(id);
const fromChain = $("fromChain"), toChain = $("toChain"), fromToken = $("fromToken"), toToken = $("toToken");
const amount = $("amount"), form = $("form"), statusEl = $("status"), results = $("results"), summary = $("summary"), errorsEl = $("errors");

function fillChains(sel, value) {
  sel.innerHTML = "";
  for (const c of Object.values(CHAINS)) {
    const o = document.createElement("option");
    o.value = c.key; o.textContent = c.name;
    sel.appendChild(o);
  }
  sel.value = value;
}

function fillTokens(chainSel, tokSel, preferred) {
  const prev = preferred ?? tokSel.value;
  tokSel.innerHTML = "";
  for (const sym of tokensFor(chainSel.value)) {
    const o = document.createElement("option");
    o.value = sym; o.textContent = sym === "ETH" && chainSel.value === "polygon" ? "ETH (WETH)" : sym;
    tokSel.appendChild(o);
  }
  if ([...tokSel.options].some((o) => o.value === prev)) tokSel.value = prev;
}

function readState() {
  return { fromChain: fromChain.value, fromToken: fromToken.value, toChain: toChain.value, toToken: toToken.value, amount: amount.value };
}

function writeUrl(req) {
  const p = new URLSearchParams(req);
  history.replaceState(null, "", "?" + p.toString());
}

function loadUrl() {
  const p = new URLSearchParams(location.search);
  fillChains(fromChain, p.get("fromChain") && CHAINS[p.get("fromChain")] ? p.get("fromChain") : "base");
  fillChains(toChain, p.get("toChain") && CHAINS[p.get("toChain")] ? p.get("toChain") : "arbitrum");
  fillTokens(fromChain, fromToken, p.get("fromToken") || "USDC");
  fillTokens(toChain, toToken, p.get("toToken") || "USDC");
  if (p.get("amount")) amount.value = p.get("amount");
}

function fmtUsd(n) {
  return n == null ? "—" : "$" + n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function render(res, req) {
  results.innerHTML = "";
  const qs = res.quotes;
  if (qs.length === 0) {
    summary.textContent = "No provider returned a live quote for this pair. Try a different amount or pair.";
  } else {
    const best = qs[0], worst = qs[qs.length - 1];
    const saved = best.outAmount - worst.outAmount;
    summary.innerHTML = "";
    const b = document.createElement("strong");
    b.textContent = `Best: ${best.provider} ${best.route} → ${formatUnits(best.outAmount, best.outDecimals, 6)} ${best.outSymbol}`;
    summary.appendChild(b);
    if (qs.length > 1) {
      const s = document.createElement("span");
      s.textContent = ` · ${formatUnits(saved, best.outDecimals, 6)} ${best.outSymbol} (${best.vsWorstPct.toFixed(3)}%) more than the worst route (${worst.provider}${worst.route ? " " + worst.route : ""})`;
      summary.appendChild(s);
    }
    const t = document.createElement("span");
    t.className = "muted";
    t.textContent = ` · live quotes fetched ${new Date(res.fetchedAt).toLocaleTimeString()}`;
    summary.appendChild(t);
  }

  for (const q of qs) {
    const tr = document.createElement("tr");
    if (q.rank === 1) tr.className = "best";
    const cells = [
      String(q.rank),
      null,
      `${formatUnits(q.outAmount, q.outDecimals, 6)} ${q.outSymbol}`,
      fmtUsd(q.outUsd),
      q.feeUsd != null ? fmtUsd(q.feeUsd) : (q.feeIn || "—"),
      formatEta(q.etaSec),
      q.rank === 1 ? "—" : `−${formatUnits(q.diffToBest, q.outDecimals, 6)} (${q.vsBestPct.toFixed(3)}%)`,
      null,
    ];
    cells.forEach((c, i) => {
      const td = document.createElement("td");
      if (i === 1) {
        const name = document.createElement("div");
        name.className = "prov";
        name.textContent = q.provider;
        const route = document.createElement("div");
        route.className = "muted small";
        route.textContent = q.route || "";
        td.append(name, route);
        if (q.note) {
          const n = document.createElement("div");
          n.className = "muted small";
          n.textContent = q.note;
          td.appendChild(n);
        }
      } else if (i === 7) {
        const a = document.createElement("a");
        a.href = q.link; a.target = "_blank"; a.rel = q.referral ? "noopener sponsored" : "noopener noreferrer";
        a.className = "btn small-btn";
        a.textContent = "Open " + (q.linkLabel || q.provider);
        td.appendChild(a);
        if (q.referral) {
          const tag = document.createElement("div");
          tag.className = "muted small";
          tag.textContent = "referral link";
          td.appendChild(tag);
        }
      } else {
        td.textContent = c;
      }
      tr.appendChild(td);
    });
    results.appendChild(tr);
  }
  $("tableWrap").hidden = qs.length === 0;

  errorsEl.innerHTML = "";
  if (res.errors.length) {
    const p = document.createElement("p");
    p.className = "muted small";
    p.textContent = "No quote from: " + res.errors.map((e) => `${e.provider} (${e.message})`).join(", ");
    errorsEl.appendChild(p);
  }
}

let running = false;
async function run() {
  if (running) return;
  const req = readState();
  const v = validateRequest(req);
  if (!v.ok) { statusEl.textContent = v.errors.join(". "); return; }
  running = true;
  $("go").disabled = true;
  statusEl.textContent = "Fetching live quotes…";
  writeUrl(req);
  try {
    const res = await compareRoutes(req);
    render(res, req);
    statusEl.textContent = `${res.quotes.length} live quote${res.quotes.length === 1 ? "" : "s"} from ${new Set(res.quotes.map((q) => q.provider)).size} provider${new Set(res.quotes.map((q) => q.provider)).size === 1 ? "" : "s"}.`;
    window.__lastResult = res;
  } catch (e) {
    statusEl.textContent = "Error: " + (e?.message || e);
  } finally {
    running = false;
    $("go").disabled = false;
  }
}

fromChain.addEventListener("change", () => fillTokens(fromChain, fromToken));
toChain.addEventListener("change", () => fillTokens(toChain, toToken));
$("swap").addEventListener("click", () => {
  const fc = fromChain.value, ft = fromToken.value;
  fromChain.value = toChain.value; fillTokens(fromChain, fromToken, toToken.value);
  toChain.value = fc; fillTokens(toChain, toToken, ft);
});
form.addEventListener("submit", (e) => { e.preventDefault(); run(); });
document.querySelectorAll("[data-preset]").forEach((b) => b.addEventListener("click", () => {
  const [fc, ft, tc, tt, amt] = b.dataset.preset.split(",");
  fromChain.value = fc; fillTokens(fromChain, fromToken, ft);
  toChain.value = tc; fillTokens(toChain, toToken, tt);
  amount.value = amt;
  run();
}));

loadUrl();
run();
