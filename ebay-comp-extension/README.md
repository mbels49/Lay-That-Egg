# eBay Comp Assistant

Browser extension that watches eBay search-results/listing pages as you
scroll and shows an "average sale price" + "suggested offer" badge on each
listing, so you get a rough comp without leaving the page to check sold
listings manually.

This reuses the same local backend built for the `whatnot-card-agent`
project (pluggable pricing providers, mock data until real API keys are
wired up) via a new generic endpoint, `/api/product-price`, that prices any
scraped listing title instead of matching against a fixed card catalog.

## Setup

1. Start the shared backend (same one used by the Whatnot project):

   ```bash
   cd ../whatnot-card-agent/backend
   python3 -m venv .venv && source .venv/bin/activate  # skip if already set up
   pip install -r requirements.txt
   cp .env.example .env  # skip if already done
   uvicorn app.main:app --host 127.0.0.1 --port 8787 --reload
   ```

2. Go to `chrome://extensions`, enable Developer Mode, "Load unpacked",
   select this `ebay-comp-extension/` folder.
3. Open an eBay search results page and scroll — badges should start
   appearing under each listing title after a moment.
4. **The CSS selectors are best-guess placeholders** (eBay's markup differs
   between the classic `.s-item` search template and newer redesigns, and
   changes over time). If badges don't appear, click the extension icon,
   inspect a listing card in DevTools, and update the selectors in the
   popup, then reload the eBay tab.

## How it works

- A `MutationObserver` watches for new listing cards as you scroll (eBay
  loads more as you go).
- An `IntersectionObserver` only fetches a price once a card actually
  scrolls into view, and results are cached by normalized title so
  scrolling back up doesn't re-fetch.
- Each request goes through the extension's background service worker to
  `POST /api/product-price` on the local backend, which returns a market
  estimate and a suggested offer (`estimate * (1 - margin_pct/100)`).

## Wiring up real pricing

Same as the Whatnot project — see `../whatnot-card-agent/README.md` for the
`PRICING_PROVIDER` / API key setup. Once a real provider (eBay sold comps,
PriceCharting, etc.) is implemented there, both extensions get real numbers
automatically since they share the backend.
