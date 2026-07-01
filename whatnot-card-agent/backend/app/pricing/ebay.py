from app.config import settings
from app.pricing.base import NotConfiguredError, PriceProvider
from app.schemas import CardMatch, MarketPrice

# TODO(tomorrow): once you have an eBay App ID, implement the real lookup:
#   1. GET https://svcs.ebay.com/services/search/FindingService/v1
#      ?OPERATION-NAME=findCompletedItems&SECURITY-APPNAME=<EBAY_APP_ID>
#      &keywords=<card.name>&itemFilter(0).name=SoldItemsOnly&itemFilter(0).value=true
#   2. Average the soldPrice of the returned items for the estimate,
#      use min/max for low/high, and len(items) for sample_size.
# Docs: https://developer.ebay.com/api-docs/user-guides/static/finding-user-guide-landing.html


class EbayPriceProvider(PriceProvider):
    name = "ebay"

    @property
    def is_configured(self) -> bool:
        return bool(settings.ebay_app_id)

    def get_market_price(self, card: CardMatch) -> MarketPrice:
        if not self.is_configured:
            raise NotConfiguredError("EBAY_APP_ID not set")
        raise NotImplementedError("eBay sold-comps lookup not implemented yet — see TODO above")
