import hashlib

from app.pricing.base import PriceProvider
from app.schemas import CardMatch, MarketPrice


class MockPriceProvider(PriceProvider):
    """Deterministic fake pricing so the whole pipeline is demoable before
    real API keys are wired up. Same card name always yields the same
    ballpark numbers so the overlay looks stable across scans.
    """

    name = "mock"

    @property
    def is_configured(self) -> bool:
        return True

    def get_market_price(self, card: CardMatch) -> MarketPrice:
        seed_text = card.name or card.raw_text or "unknown"
        digest = hashlib.sha256(seed_text.lower().encode()).hexdigest()
        # Turn part of the hash into a plausible price between $5 and $305.
        estimate = 5 + (int(digest[:8], 16) % 30000) / 100
        return MarketPrice(
            provider=self.name,
            estimate=round(estimate, 2),
            low=round(estimate * 0.85, 2),
            high=round(estimate * 1.2, 2),
            sample_size=0,
            note=(
                "DEMO DATA — no pricing API key configured yet. "
                "Set PRICING_PROVIDER and the matching *_API_KEY in .env to use real comps."
            ),
        )
