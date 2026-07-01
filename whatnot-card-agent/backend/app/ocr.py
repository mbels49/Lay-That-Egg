import base64
import io
import logging

from PIL import Image

logger = logging.getLogger(__name__)

try:
    import pytesseract
except ImportError:  # pragma: no cover - only hit if the OS package isn't installed
    pytesseract = None


def extract_text_from_base64(image_base64: str) -> str:
    """OCR a screenshot (desktop-capture path) into raw text.

    Used when we only have pixels (e.g. a mirrored phone screen) and can't
    read the DOM directly the way the browser extension can.
    """
    if pytesseract is None:
        logger.warning("pytesseract/tesseract not installed — returning empty OCR text")
        return ""

    if "," in image_base64:
        # Strip a data URL prefix like "data:image/png;base64," if present.
        image_base64 = image_base64.split(",", 1)[1]

    image_bytes = base64.b64decode(image_base64)
    image = Image.open(io.BytesIO(image_bytes)).convert("L")
    return pytesseract.image_to_string(image)
