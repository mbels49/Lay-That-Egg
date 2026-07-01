from abc import ABC, abstractmethod

from app.schemas import CardMatch, MarketPrice


class NotConfiguredError(Exception):
    """Raised when a provider is selected but its API credentials are missing."""


class PriceProvider(ABC):
    name: str = "base"

    @property
    @abstractmethod
    def is_configured(self) -> bool:
        ...

    @abstractmethod
    def get_market_price(self, card: CardMatch) -> MarketPrice:
        """Look up a market price estimate for the identified card.

        Implementations should raise NotConfiguredError if required
        credentials are missing, so the caller can fall back to the mock
        provider instead of crashing the request.
        """
