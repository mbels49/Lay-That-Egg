// NOTE: Whatnot's real DOM structure isn't known here — these selectors are
// placeholders. Use the popup (click the extension icon) to punch in the
// real ones once you inspect a live auction page with DevTools:
//   1. Right-click the listing title -> Inspect -> copy a CSS selector.
//   2. Right-click the current-bid amount -> Inspect -> copy a CSS selector.
const DEFAULTS = {
  enabled: true,
  titleSelector: "[data-testid='product-title'], .listing-title, h1",
  bidSelector: "[data-testid='current-bid'], .current-bid, .bid-amount",
  pollMs: 4000,
  marginPct: 30,
};

let overlayEl = null;
let pollTimer = null;

function ensureOverlay() {
  if (overlayEl) return overlayEl;
  overlayEl = document.createElement("div");
  overlayEl.id = "wca-overlay";
  overlayEl.innerHTML = `
    <div class="wca-header">Card Auction Assistant</div>
    <div class="wca-row"><span class="wca-label">Card</span><span id="wca-card">—</span></div>
    <div class="wca-row"><span class="wca-label">Current bid</span><span id="wca-bid">—</span></div>
    <div class="wca-row"><span class="wca-label">Market est.</span><span id="wca-market">—</span></div>
    <div class="wca-row wca-highlight"><span class="wca-label">Suggested max</span><span id="wca-max">—</span></div>
    <div class="wca-note" id="wca-note"></div>
  `;
  document.body.appendChild(overlayEl);
  return overlayEl;
}

function scrapeText(selectorList) {
  for (const selector of selectorList.split(",").map((s) => s.trim())) {
    const el = document.querySelector(selector);
    if (el && el.textContent.trim()) return el.textContent.trim();
  }
  return "";
}

function renderResult(data) {
  ensureOverlay();
  document.getElementById("wca-card").textContent = data.card.matched
    ? `${data.card.name} (${data.card.set_name || "?"})`
    : "Not recognized yet";
  document.getElementById("wca-bid").textContent =
    data.current_bid != null ? `$${data.current_bid.toFixed(2)}` : "—";
  document.getElementById("wca-market").textContent = data.market_price.estimate != null
    ? `$${data.market_price.estimate.toFixed(2)}`
    : "—";
  document.getElementById("wca-max").textContent = data.recommendation.max_bid != null
    ? `$${data.recommendation.max_bid.toFixed(2)}`
    : "—";
  document.getElementById("wca-note").textContent = data.market_price.note || "";
}

function tick(settings) {
  if (!settings.enabled) return;

  const listing_title = scrapeText(settings.titleSelector);
  const current_bid_text = scrapeText(settings.bidSelector);
  if (!listing_title && !current_bid_text) return;

  chrome.runtime.sendMessage(
    {
      type: "IDENTIFY",
      payload: {
        source: "extension",
        listing_title,
        current_bid_text,
        margin_pct: settings.marginPct,
      },
    },
    (response) => {
      if (response && response.ok) renderResult(response.data);
    }
  );
}

function start() {
  chrome.storage.sync.get(DEFAULTS, (settings) => {
    if (pollTimer) clearInterval(pollTimer);
    ensureOverlay();
    tick(settings);
    pollTimer = setInterval(() => tick(settings), settings.pollMs);
  });
}

chrome.storage.onChanged.addListener(() => start());
start();
