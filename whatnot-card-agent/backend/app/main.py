import re

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.card_matcher import match_text
from app.ocr import extract_text_from_base64
from app.pricing.factory import get_market_price
from app.recommend import compute_recommendation
from app.schemas import IdentifyRequest, IdentifyResponse

app = FastAPI(title="Whatnot Card Auction Assistant")

# Local-only tool: the extension runs as a content script and the desktop
# capture app runs as a plain script, neither has a browser-enforced origin
# we need to lock down, so CORS is left open for simplicity.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


def _parse_currency(text: str | None) -> float | None:
    if not text:
        return None
    match = re.search(r"[\d,]+\.?\d*", text)
    if not match:
        return None
    return float(match.group(0).replace(",", ""))


@app.get("/api/health")
def health() -> dict:
    return {"status": "ok"}


@app.post("/api/identify", response_model=IdentifyResponse)
def identify(payload: IdentifyRequest) -> IdentifyResponse:
    if payload.listing_title:
        raw_text = payload.listing_title
    elif payload.image_base64:
        raw_text = extract_text_from_base64(payload.image_base64)
    else:
        raw_text = ""

    card = match_text(raw_text)
    market_price = get_market_price(card)
    recommendation = compute_recommendation(market_price, payload.margin_pct)
    current_bid = _parse_currency(payload.current_bid_text)

    return IdentifyResponse(
        card=card,
        current_bid=current_bid,
        market_price=market_price,
        recommendation=recommendation,
    )
