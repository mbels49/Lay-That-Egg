# Whatnot Card Auction Assistant

Watches a Whatnot card auction (desktop browser tab, or a mirrored mobile
screen) and shows an overlay with the current bid, an estimated market
value for the card, and a suggested max bid.

This is an informational tool — it does not place bids for you.

## Architecture

```
┌────────────────┐        ┌────────────────┐
│ Browser         │        │ Desktop screen  │
│ extension       │        │ capture app     │
│ (desktop tabs,  │        │ (mirrored phone,│
│ scrapes DOM     │        │ OBS, any window,│
│ text directly)  │        │ OCR'd)          │
└───────┬────────┘        └───────┬────────┘
        │  POST /api/identify              │
        └──────────────┬────────────────────┘
                        ▼
              ┌───────────────────┐
              │  Local backend     │
              │  (FastAPI)         │
              │  - OCR             │
              │  - card matching   │
              │  - pricing         │
              │    (pluggable)     │
              │  - recommendation  │
              └───────────────────┘
```

Both clients are thin: they just capture text/pixels and render the
response. All the "brain" logic lives in one place (`backend/`) so pricing
API keys and the card catalog only need to be wired up once.

## Setup

### 1. Backend

```bash
cd backend
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --host 127.0.0.1 --port 8787 --reload
```

OCR (used by the desktop-capture path) needs the `tesseract` binary
installed separately:
- macOS: `brew install tesseract`
- Ubuntu/Debian: `sudo apt install tesseract-ocr`

Without it, OCR text extraction just returns an empty string instead of
crashing (see `app/ocr.py`), so the backend still runs fine for the
extension path (which reads the DOM directly, no OCR needed).

Check it's alive: `curl http://127.0.0.1:8787/api/health`

There's also a sealed-box rip-vs-hold evaluator, separate from the
live-auction flow above: `GET /api/box-eval/{product_id}` returns the
box's top chase cards (raw + graded pricing, PSA/BGS/CGC population) and
a computed rip EV vs. the sealed box price, e.g.:

```bash
curl http://127.0.0.1:8787/api/box-eval/topps-chrome-baseball-2024
```

Backed by `app/data/box_database.sample.json` for now — see the
`TODO(tomorrow)` in `app/box_eval.py` for wiring up real population/comp
feeds. The `recommendation` and `summary_text` are computed from the
data (EV vs. sealed price margin, population growth trend), not stored.

### 2. Browser extension (desktop Whatnot tabs)

1. Go to `chrome://extensions`, enable Developer Mode, "Load unpacked", select `extension/`.
2. Open a live Whatnot auction, then click the extension icon to open settings.
3. **The CSS selectors are placeholders** — Whatnot's real markup wasn't
   available while scaffolding this. Right-click the listing title in
   DevTools → Copy → Copy selector, same for the current bid amount, and
   paste them into the popup.
4. An overlay should appear top-right of the page once selectors match.

### 3. Desktop screen-capture app (mirrored phone, OBS, any window)

```bash
cd desktop-capture
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
python capture.py
```

First run prompts you to drag a box around the area showing the listing
title/bid (e.g. on a mirrored phone screen via QuickTime/scrcpy/AirServer).
The region is saved to `config.yaml` for next time. A small floating,
draggable overlay window shows the live results.

## Wiring up real pricing (tomorrow's TODO)

Right now `PRICING_PROVIDER=mock` in `.env` returns demo numbers so the
whole pipeline is testable end-to-end. To go live:

1. Pick a provider and get API credentials:
   - **TCGPlayer** — Pokémon/MTG/etc. market pricing.
   - **eBay** (Finding API) — sold/completed listing comps, works for both TCG and sports cards.
   - **PriceCharting** — single API covering both TCG and sports cards (good option since we're doing "mixed" cards).
2. Fill in the matching key(s) in `backend/.env` and set `PRICING_PROVIDER`.
3. Implement the `get_market_price` method in the matching file under
   `backend/app/pricing/` — each stub has a `TODO(tomorrow)` comment with
   the exact endpoint and fields to use.
4. Expand `backend/app/data/card_database.sample.json` (or swap
   `card_matcher.py` to query a real catalog API) so more cards are
   recognized — right now it only has a handful of sample entries.

## Notes / caveats

- The extension's CSS selectors will need to be corrected against Whatnot's
  actual DOM (see step 3 above) — they're best-guess placeholders.
- Card identification is currently just fuzzy text matching (OCR or scraped
  title) against a small local list. For higher accuracy on cards shown
  only as video (no on-screen text), a real image-matching/vision model
  would be the next upgrade — `card_matcher.py` is structured so that can
  be swapped in without touching the API layer.
- `margin_pct` (default 30%) controls how far below the market estimate the
  suggested max bid is — tune it in `.env` (backend) or the extension
  popup / `config.yaml` (desktop).
