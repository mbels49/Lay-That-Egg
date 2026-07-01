from app.config import settings
from app.schemas import MarketPrice, Recommendation


def compute_recommendation(market_price: MarketPrice, margin_pct: float | None = None) -> Recommendation:
    margin = margin_pct if margin_pct is not None else settings.default_margin_pct

    if market_price.estimate is None:
        return Recommendation(
            max_bid=None,
            margin_pct=margin,
            reasoning="No market estimate available yet — can't suggest a max bid.",
        )

    max_bid = round(market_price.estimate * (1 - margin / 100), 2)
    reasoning = (
        f"Suggesting {margin:.0f}% below the ${market_price.estimate:.2f} market estimate "
        f"({market_price.provider}) to leave room for fees, condition risk, and resale margin."
    )
    return Recommendation(max_bid=max_bid, margin_pct=margin, reasoning=reasoning)
