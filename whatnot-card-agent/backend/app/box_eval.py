import json
from functools import lru_cache
from pathlib import Path

from app.schemas import BoxEvaluation, BoxEvaluationResponse, BoxInfo, TopCard

DATA_PATH = Path(__file__).parent / "data" / "box_database.sample.json"

# TODO(tomorrow): swap the sample JSON for real feeds — a population API
# (PSA/BGS/CGC) and a sales-comp pipeline (raw + graded) per top_cards
# entry. Once real EV inputs (rip_ev_raw/rip_ev_blended) are available,
# only _load_database needs to change; compute_box_evaluation already
# derives the recommendation from those numbers.


class BoxNotFoundError(Exception):
    """Raised when no sealed-box data exists for the requested product_id."""


@lru_cache(maxsize=1)
def _load_database() -> dict[str, dict]:
    with open(DATA_PATH) as f:
        boxes = json.load(f)
    return {entry["box"]["product_id"]: entry for entry in boxes}


def compute_box_evaluation(box: BoxInfo, top_cards: list[TopCard], ev_inputs: dict) -> BoxEvaluation:
    rip_ev_raw = ev_inputs["rip_ev_raw"]
    rip_ev_blended = ev_inputs["rip_ev_blended"]
    sealed_box_price = box.sealed_box_avg_price

    margin_raw = (rip_ev_raw / sealed_box_price) - 1 if sealed_box_price else 0.0
    margin_blended = (rip_ev_blended / sealed_box_price) - 1 if sealed_box_price else 0.0

    if margin_raw >= 0:
        recommendation = "rip"
    elif margin_blended >= 0.15:
        recommendation = "hold"
    else:
        recommendation = "pass"

    growth_values = [c.population.pop_growth_30d_pct for c in top_cards if c.population.pop_growth_30d_pct is not None]
    avg_growth = sum(growth_values) / len(growth_values) if growth_values else 0.0
    growth_desc = (
        "population growth has flattened" if avg_growth < 8
        else "population is still climbing fast"
    )

    summary_text = (
        f"Rip EV based on raw comps is ${rip_ev_raw:,.2f} against a ${sealed_box_price:,.2f} sealed box price "
        f"({margin_raw:+.1%} margin); blended EV (raw + graded) is ${rip_ev_blended:,.2f}. "
        f"Across the top {len(top_cards)} chase card{'s' if len(top_cards) != 1 else ''}, {growth_desc} "
        f"(avg 30-day pop growth {avg_growth:.1f}%)."
    )

    return BoxEvaluation(
        rip_ev_raw=rip_ev_raw,
        rip_ev_blended=rip_ev_blended,
        sealed_box_price=sealed_box_price,
        recommendation=recommendation,
        summary_text=summary_text,
    )


def evaluate_box(product_id: str) -> BoxEvaluationResponse:
    entry = _load_database().get(product_id)
    if entry is None:
        raise BoxNotFoundError(f"No box data for product_id '{product_id}'")

    box = BoxInfo(**entry["box"])
    top_cards = [TopCard(**c) for c in entry["top_cards"]]
    evaluation = compute_box_evaluation(box, top_cards, entry["ev_inputs"])

    return BoxEvaluationResponse(box=box, top_cards=top_cards, box_evaluation=evaluation)
