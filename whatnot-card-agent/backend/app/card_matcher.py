import difflib
import json
from functools import lru_cache
from pathlib import Path

from app.schemas import CardMatch

DATA_PATH = Path(__file__).parent / "data" / "card_database.sample.json"

# TODO(tomorrow): swap the sample JSON for a real catalog (TCGPlayer's
# /catalog/products and a sports-card checklist export both work), or point
# this at a database once the pricing API is wired up.


@lru_cache(maxsize=1)
def _load_database() -> list[dict]:
    with open(DATA_PATH) as f:
        return json.load(f)


def match_text(text: str) -> CardMatch:
    """Fuzzy-match OCR'd or scraped listing text against the known card list."""
    text = (text or "").strip()
    if not text:
        return CardMatch(matched=False, raw_text=text)

    lowered = text.lower()
    candidates: dict[str, dict] = {}
    for card in _load_database():
        candidates[card["name"].lower()] = card
        for alias in card.get("aliases", []):
            candidates[alias.lower()] = card

    best = difflib.get_close_matches(lowered, candidates.keys(), n=1, cutoff=0.4)
    if not best:
        return CardMatch(matched=False, raw_text=text)

    card = candidates[best[0]]
    confidence = difflib.SequenceMatcher(None, lowered, best[0]).ratio()
    return CardMatch(
        matched=True,
        name=card["name"],
        set_name=card.get("set_name"),
        category=card.get("category", "other"),
        confidence=round(confidence, 2),
        raw_text=text,
    )
