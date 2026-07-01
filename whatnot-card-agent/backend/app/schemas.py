from typing import Literal, Optional

from pydantic import BaseModel


class IdentifyRequest(BaseModel):
    source: Literal["extension", "desktop"]
    # Extension path: page text scraped directly from the DOM (no OCR needed).
    listing_title: Optional[str] = None
    current_bid_text: Optional[str] = None
    # Desktop path: a screenshot of the region showing the listing, base64-encoded JPEG/PNG.
    image_base64: Optional[str] = None
    # Optional override of the default margin for this request.
    margin_pct: Optional[float] = None


class CardMatch(BaseModel):
    matched: bool
    name: Optional[str] = None
    set_name: Optional[str] = None
    category: Optional[Literal["pokemon", "sports", "other"]] = None
    confidence: float = 0.0
    raw_text: str = ""


class MarketPrice(BaseModel):
    provider: str
    estimate: Optional[float] = None
    low: Optional[float] = None
    high: Optional[float] = None
    sample_size: int = 0
    note: Optional[str] = None


class Recommendation(BaseModel):
    max_bid: Optional[float] = None
    margin_pct: float
    reasoning: str


class IdentifyResponse(BaseModel):
    card: CardMatch
    current_bid: Optional[float] = None
    market_price: MarketPrice
    recommendation: Recommendation


class ProductPriceRequest(BaseModel):
    # Raw eBay listing title, scraped straight from the DOM as you scroll —
    # no fixed catalog to match against since eBay covers arbitrary products.
    title: str
    margin_pct: Optional[float] = None


class ProductPriceResponse(BaseModel):
    query: str
    market_price: MarketPrice
    recommendation: Recommendation
