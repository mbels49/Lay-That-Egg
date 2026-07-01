// NOTE: eBay's exact markup varies by layout/experiment and changes over
// time, so these are best-guess selectors covering the classic ".s-item"
// search-results template and the newer ".s-card" one. If badges don't show
// up, open the popup and update the selectors after inspecting the page
// with DevTools (right-click a listing card -> Inspect -> copy selector).
const DEFAULTS = {
  enabled: true,
  itemSelector: "li.s-item, div.s-card, [data-testid='item-card']",
  titleSelector: ".s-item__title, .s-card__title, [data-testid='item-title']",
  marginPct: 30,
};

const PROCESSED_ATTR = "data-wca-processed";
const priceCache = new Map(); // normalized title -> { status: 'pending'|'done', data }
let settings = DEFAULTS;
let observer = null;

function normalize(title) {
  return title.trim().toLowerCase().replace(/\s+/g, " ");
}

function scrapeTitle(item) {
  for (const selector of settings.titleSelector.split(",").map((s) => s.trim())) {
    const el = item.querySelector(selector);
    if (el && el.textContent.trim()) return el.textContent.trim();
  }
  return "";
}

function makeBadge() {
  const badge = document.createElement("div");
  badge.className = "wca-badge";
  badge.innerHTML = `<span class="wca-badge-avg">Avg: …</span> <span class="wca-badge-offer">Offer: …</span>`;
  return badge;
}

function fillBadge(badge, data) {
  const estimate = data.market_price.estimate;
  const maxOffer = data.recommendation.max_bid;
  badge.querySelector(".wca-badge-avg").textContent = estimate != null ? `Avg: $${estimate.toFixed(2)}` : "Avg: n/a";
  badge.querySelector(".wca-badge-offer").textContent = maxOffer != null ? `Offer up to: $${maxOffer.toFixed(2)}` : "";
  badge.title = data.market_price.note || "";
}

function requestPrice(title) {
  return new Promise((resolve) => {
    chrome.runtime.sendMessage(
      { type: "PRODUCT_PRICE", payload: { title, margin_pct: settings.marginPct } },
      (response) => resolve(response)
    );
  });
}

async function handleItem(item) {
  const title = scrapeTitle(item);
  if (!title) return;

  const badge = makeBadge();
  item.appendChild(badge);

  const key = normalize(title);
  const cached = priceCache.get(key);
  if (cached && cached.status === "done") {
    fillBadge(badge, cached.data);
    return;
  }
  if (cached && cached.status === "pending") {
    return; // another card with the same title is already fetching; skip duplicate request
  }

  priceCache.set(key, { status: "pending" });
  const response = await requestPrice(title);
  if (response && response.ok) {
    priceCache.set(key, { status: "done", data: response.data });
    fillBadge(badge, response.data);
  } else {
    badge.querySelector(".wca-badge-avg").textContent = "Avg: error";
    priceCache.delete(key);
  }
}

function observeItem(item) {
  if (item.hasAttribute(PROCESSED_ATTR)) return;
  item.setAttribute(PROCESSED_ATTR, "1");
  observer.observe(item);
}

function scanForItems(root = document) {
  if (!settings.enabled) return;
  for (const selector of settings.itemSelector.split(",").map((s) => s.trim())) {
    root.querySelectorAll(selector).forEach(observeItem);
  }
}

function setupObservers() {
  observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          handleItem(entry.target);
          observer.unobserve(entry.target); // only need to price it once
        }
      }
    },
    { rootMargin: "300px" }
  );

  const mutationObserver = new MutationObserver(() => scanForItems());
  mutationObserver.observe(document.body, { childList: true, subtree: true });

  scanForItems();
}

chrome.storage.sync.get(DEFAULTS, (stored) => {
  settings = stored;
  setupObservers();
});

chrome.storage.onChanged.addListener((changes) => {
  for (const [key, { newValue }] of Object.entries(changes)) {
    settings[key] = newValue;
  }
});
