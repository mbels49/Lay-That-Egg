from app.config import settings
from app.pricing.base import NotConfiguredError, PriceProvider
from app.schemas import CardMatch, MarketPrice

# TODO(tomorrow): once you have a PriceCharting API key, implement the real lookup:
#   GET https://www.pricecharting.com/api/product?t=<PRICECHARTING_API_KEY>&q=<card.name>
#   Response includes loose-price/cib-price/new-price in pennies — pick the
#   field that matches "raw/ungraded" card condition and divide by 100.
# Docs: https://www.pricecharting.com/api-documentation
# Good fit here since it covers both TCG and sports cards in one API.


class PriceChartingProvider(PriceProvider):
    name = "pricecharting"

    @property
    def is_configured(self) -> bool:
        return bool(settings.pricecharting_api_key)

    def get_market_price(self, card: CardMatch) -> MarketPrice:
        if not self.is_configured:
            raise NotConfiguredError("PRICECHARTING_API_KEY not set")
        raise NotImplementedError("PriceCharting lookup not implemented yet — see TODO above")
