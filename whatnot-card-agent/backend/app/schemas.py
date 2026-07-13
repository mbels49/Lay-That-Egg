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


class BoxInfo(BaseModel):
    product_id: str
    name: str
    manufacturer: str
    sport: str
    release_date: str
    box_art_image_url: Optional[str] = None
    sealed_box_avg_price: float
    sealed_box_sample_size: int = 0


class RawCardPricing(BaseModel):
    avg_sale_price: float
    median_sale_price: float
    sample_size: int = 0
    last_sold_date: Optional[str] = None
    last_sold_price: Optional[float] = None


class GradedPriceEntry(BaseModel):
    avg_sale_price: float
    sample_size: int = 0


class CardPricing(BaseModel):
    raw: RawCardPricing
    graded: dict[str, GradedPriceEntry] = {}


class Population(BaseModel):
    PSA: dict[str, int] = {}
    BGS: dict[str, int] = {}
    CGC: dict[str, int] = {}
    pop_growth_30d_pct: Optional[float] = None


class TopCard(BaseModel):
    card_id: str
    player_name: str
    card_number: str
    variant: str
    image_url: Optional[str] = None
    pricing: CardPricing
    population: Population
    rank_in_product: int


class BoxEvaluation(BaseModel):
    rip_ev_raw: float
    rip_ev_blended: float
    sealed_box_price: float
    recommendation: Literal["rip", "hold", "pass"]
    summary_text: str


class BoxEvaluationResponse(BaseModel):
    box: BoxInfo
    top_cards: list[TopCard]
    box_evaluation: BoxEvaluation
