from app.config import settings
from app.pricing.base import NotConfiguredError, PriceProvider
from app.schemas import CardMatch, MarketPrice

# TODO(tomorrow): once you have a TCGPlayer API key, implement the real lookup:
#   1. POST https://api.tcgplayer.com/token to exchange TCGPLAYER_API_KEY/SECRET
#      for a bearer token (cache it, it's valid ~14 days).
#   2. GET /catalog/products?productName=<card.name> to resolve a productId.
#   3. GET /pricing/product/<productId> for market price / low / mid / high.
# Docs: https://docs.tcgplayer.com/


class TCGPlayerPriceProvider(PriceProvider):
    name = "tcgplayer"

    @property
    def is_configured(self) -> bool:
        return bool(settings.tcgplayer_api_key and settings.tcgplayer_api_secret)

    def get_market_price(self, card: CardMatch) -> MarketPrice:
        if not self.is_configured:
            raise NotConfiguredError("TCGPLAYER_API_KEY / TCGPLAYER_API_SECRET not set")
        raise NotImplementedError("TCGPlayer lookup not implemented yet — see TODO above")
