import io
import logging
import os
import re
from contextlib import asynccontextmanager
from typing import Optional

import cv2
import numpy as np
from fastapi import FastAPI, File, HTTPException, UploadFile
from PIL import Image, ImageOps

PLATE_PATTERN = re.compile(r"([A-Z]{3}[0-9]{2}[0-9A-Z]?)")
ALLOWED_TYPES = {"image/jpeg", "image/jpg", "image/png", "image/webp"}
MAX_IMAGE_BYTES = 5 * 1024 * 1024

DEFAULT_DETECTOR_MODEL = "yolo-v9-t-384-license-plate-end2end"
DEFAULT_OCR_MODEL = "cct-xs-v2-global-model"

logger = logging.getLogger("matrics-lpr")

_alpr = None


def _get_alpr():
    global _alpr
    if _alpr is None:
        from fast_alpr import ALPR

        detector = os.getenv("ALPR_DETECTOR_MODEL", DEFAULT_DETECTOR_MODEL)
        ocr = os.getenv("ALPR_OCR_MODEL", DEFAULT_OCR_MODEL)
        _alpr = ALPR(detector_model=detector, ocr_model=ocr)
    return _alpr


@asynccontextmanager
async def lifespan(_app: FastAPI):
    if os.getenv("OCR_PRELOAD", "true").strip().lower() != "false":
        try:
            _get_alpr()
            logger.info("FastALPR (YOLOv9 + fast-plate-ocr ONNX) precargado.")
        except Exception as exc:
            logger.warning("No se pudo precargar FastALPR: %s", exc)
    yield


app = FastAPI(
    title="MatrIcS LPR/ALPR Service",
    version="2.0.0",
    description=(
        "Microservicio especializado de detección y lectura de placas "
        "colombianas con YOLOv9 + fast-plate-ocr sobre ONNX Runtime (HU-09)."
    ),
    lifespan=lifespan,
)


def _compute_ocr_confidence(raw_text: str, raw_conf) -> float:
    """Calcula la confianza (0-100) usando el mínimo sobre los caracteres leídos."""
    if raw_conf is None:
        return 0.0
    if isinstance(raw_conf, (list, tuple)):
        char_count = max(1, len(raw_text.strip()))
        relevant = [float(c) for c in raw_conf[:char_count]]
        score = min(relevant) if relevant else 0.0
    else:
        score = float(raw_conf)
    return round(max(0.0, min(100.0, score * 100.0)), 2)


def extract_plate_from_alpr(results: list) -> tuple[Optional[str], float]:
    best_plate: Optional[str] = None
    best_conf = 0.0

    for item in results:
        ocr = getattr(item, "ocr", None)
        if ocr is None or not getattr(ocr, "text", None):
            continue

        raw_text = str(ocr.text)
        cleaned = re.sub(r"[^A-Z0-9]", "", raw_text.upper())
        match = PLATE_PATTERN.search(cleaned)
        if not match:
            continue

        conf = _compute_ocr_confidence(cleaned, getattr(ocr, "confidence", None))
        if best_plate is None or conf >= best_conf:
            best_plate = match.group(1)
            best_conf = conf

    return best_plate, best_conf


def _enhance_contrast_bgr(bgr_img: np.ndarray) -> np.ndarray:
    """Mejora el contraste local (CLAHE) para tomas nocturnas, sombra o lluvia."""
    lab = cv2.cvtColor(bgr_img, cv2.COLOR_BGR2LAB)
    l_chan, a_chan, b_chan = cv2.split(lab)
    clahe = cv2.createCLAHE(clipLimit=2.5, tileGridSize=(8, 8))
    l_enhanced = clahe.apply(l_chan)
    merged = cv2.merge((l_enhanced, a_chan, b_chan))
    return cv2.cvtColor(merged, cv2.COLOR_LAB2BGR)


@app.get("/health")
def health():
    return {
        "status": "ok",
        "service": "matrics-lpr-service",
        "engine": "fast-alpr",
    }


@app.post("/ocr/placa")
async def recognize_plate(imagen: UploadFile = File(...)):
    if imagen.content_type not in ALLOWED_TYPES:
        raise HTTPException(
            status_code=400,
            detail="Formato no soportado. Envíe una imagen .jpg, .png o .webp.",
        )

    raw_bytes = await imagen.read(MAX_IMAGE_BYTES + 1)
    if not raw_bytes:
        raise HTTPException(status_code=400, detail="La imagen está vacía.")
    if len(raw_bytes) > MAX_IMAGE_BYTES:
        raise HTTPException(
            status_code=413,
            detail="La imagen supera el tamaño máximo permitido de 5 MB.",
        )

    try:
        pil_img = ImageOps.exif_transpose(Image.open(io.BytesIO(raw_bytes))).convert(
            "RGB"
        )
        bgr_img = cv2.cvtColor(np.array(pil_img), cv2.COLOR_RGB2BGR)

        alpr = _get_alpr()
        results = alpr.predict(bgr_img)
        placa, confianza = extract_plate_from_alpr(results)

        # Segundo intento con mejora de contraste si no se detectó placa válida
        if placa is None:
            enhanced = _enhance_contrast_bgr(bgr_img)
            results = alpr.predict(enhanced)
            placa, confianza = extract_plate_from_alpr(results)

        return {"placa": placa, "confianza": confianza}
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(
            status_code=500, detail=f"Error procesando imagen ALPR: {exc}"
        ) from exc
