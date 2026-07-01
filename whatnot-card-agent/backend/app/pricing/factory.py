import logging

from app.config import settings
from app.pricing.base import NotConfiguredError, PriceProvider
from app.pricing.ebay import EbayPriceProvider
from app.pricing.mock import MockPriceProvider
from app.pricing.pricecharting import PriceChartingProvider
from app.pricing.tcgplayer import TCGPlayerPriceProvider
from app.schemas import CardMatch, MarketPrice

logger = logging.getLogger(__name__)

_PROVIDERS: dict[str, type[PriceProvider]] = {
    "mock": MockPriceProvider,
    "tcgplayer": TCGPlayerPriceProvider,
    "ebay": EbayPriceProvider,
    "pricecharting": PriceChartingProvider,
}

_mock = MockPriceProvider()


def get_configured_provider() -> PriceProvider:
    provider_cls = _PROVIDERS.get(settings.pricing_provider, MockPriceProvider)
    return provider_cls()


def get_market_price(card: CardMatch) -> MarketPrice:
    """Fetch a market price using the configured provider, transparently
    falling back to demo data if that provider isn't set up yet.
    """
    provider = get_configured_provider()
    try:
        return provider.get_market_price(card)
    except NotConfiguredError as exc:
        logger.warning("Pricing provider '%s' not configured (%s); using mock data", provider.name, exc)
        return _mock.get_market_price(card)
    except NotImplementedError as exc:
        logger.warning("Pricing provider '%s' not implemented yet (%s); using mock data", provider.name, exc)
        return _mock.get_market_price(card)
