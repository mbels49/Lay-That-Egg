"""Screen-capture client: watches a screen region (e.g. a mirrored phone
showing Whatnot, or any window) and shows a floating overlay with the
current card's market price and suggested max bid.

Usage:
    pip install -r requirements.txt
    python capture.py
"""

import base64
import io
import logging
from pathlib import Path

import mss
import requests
import yaml
from PIL import Image

from overlay_window import OverlayWindow
from region_selector import select_region

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
logger = logging.getLogger(__name__)

CONFIG_PATH = Path(__file__).parent / "config.yaml"
EXAMPLE_PATH = Path(__file__).parent / "config.example.yaml"


def load_config() -> dict:
    path = CONFIG_PATH if CONFIG_PATH.exists() else EXAMPLE_PATH
    with open(path) as f:
        return yaml.safe_load(f) or {}


def save_config(config: dict) -> None:
    with open(CONFIG_PATH, "w") as f:
        yaml.safe_dump(config, f)


def capture_region_base64(sct: mss.mss, region: tuple[int, int, int, int]) -> str:
    left, top, width, height = region
    monitor = {"left": left, "top": top, "width": width, "height": height}
    raw = sct.grab(monitor)
    image = Image.frombytes("RGB", raw.size, raw.bgra, "raw", "BGRX")
    buf = io.BytesIO()
    image.save(buf, format="JPEG", quality=85)
    return base64.b64encode(buf.getvalue()).decode()


def main():
    config = load_config()

    if not config.get("region"):
        logger.info("No capture region configured — drag a box around the listing area.")
        region = select_region()
        config["region"] = list(region)
        save_config(config)
    else:
        region = tuple(config["region"])

    backend_url = config.get("backend_url", "http://127.0.0.1:8787")
    poll_seconds = config.get("poll_seconds", 4)
    margin_pct = config.get("margin_pct", 30)

    overlay = OverlayWindow()
    sct = mss.mss()

    def scan():
        try:
            image_base64 = capture_region_base64(sct, region)
            response = requests.post(
                f"{backend_url}/api/identify",
                json={"source": "desktop", "image_base64": image_base64, "margin_pct": margin_pct},
                timeout=10,
            )
            response.raise_for_status()
            overlay.update_result(response.json())
        except requests.RequestException as exc:
            logger.warning("Backend request failed: %s", exc)
        except Exception:
            logger.exception("Scan failed")

    overlay.tick(poll_seconds * 1000, scan)
    overlay.run()


if __name__ == "__main__":
    main()
