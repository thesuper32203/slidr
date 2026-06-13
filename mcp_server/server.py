import io
import os
import sys

import requests as req_lib
from fastapi import FastAPI, Header, HTTPException, Query
from fastapi.responses import JSONResponse, Response
from PIL import Image, ImageDraw, ImageFont
from pydantic import BaseModel

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _lib import pinterest  # noqa: E402

# Image-search service for slidr's MCP server (which runs on Vercel). Kept on
# Cloud Run because pinscrape pulls in opencv/native libs that don't fit Vercel
# serverless. Exposes a single GET /search the Vercel search_images tool calls.

API_KEY = os.environ.get("SCRAPER_API_KEY", "")

app = FastAPI(title="slidr-scraper")


@app.get("/")
@app.get("/health")
def health():
    return {"ok": True}


@app.get("/search")
def search(
    q: str = Query(..., min_length=1),
    limit: int = Query(15, ge=1, le=20),
    x_api_key: str | None = Header(default=None, alias="X-API-Key"),
):
    # Fail closed: no requests served unless the shared secret is configured and matches.
    if not API_KEY or x_api_key != API_KEY:
        raise HTTPException(status_code=401, detail="unauthorized")
    try:
        urls = pinterest.search(q, limit)
    except Exception:
        # Never 500 — the caller treats an empty list as "no images found".
        return JSONResponse([], status_code=200)
    return JSONResponse(urls or [])


class RenderRequest(BaseModel):
    image_url: str
    text: str


@app.post("/render")
def render(
    body: RenderRequest,
    x_api_key: str | None = Header(default=None, alias="X-API-Key"),
):
    if not API_KEY or x_api_key != API_KEY:
        raise HTTPException(status_code=401, detail="unauthorized")
    try:
        r = req_lib.get(body.image_url, timeout=10)
        r.raise_for_status()
        img = Image.open(io.BytesIO(r.content)).convert("RGB")
    except Exception:
        raise HTTPException(status_code=400, detail="could not fetch image")

    w, h = img.size

    draw = ImageDraw.Draw(img)

    font_size = max(28, w // 18)
    # load_default() ignores font_size (fixed ~11px bitmap), so a fallback to it
    # silently breaks sizing. Try the installed DejaVu bold by absolute path and
    # by name before giving up.
    font = None
    for fp in (
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
        "DejaVuSans-Bold.ttf",
    ):
        try:
            font = ImageFont.truetype(fp, font_size)
            break
        except Exception:
            continue
    if font is None:
        font = ImageFont.load_default()

    # TikTok-style caption: bold white text with a thick black outline drawn
    # straight onto the photo (no scrim bar). The stroke keeps it readable on
    # any background.
    stroke = max(2, font_size // 12)

    # Word-wrap to 85% image width (account for the stroke widening each line).
    words = body.text.split()
    lines, line = [], []
    for word in words:
        test = " ".join(line + [word])
        bbox = draw.textbbox((0, 0), test, font=font, stroke_width=stroke)
        if bbox[2] - bbox[0] > w * 0.85 and line:
            lines.append(" ".join(line))
            line = [word]
        else:
            line.append(word)
    if line:
        lines.append(" ".join(line))

    line_h = font_size + max(8, font_size // 5)
    total_h = line_h * len(lines)
    y = (h - total_h) // 2
    for ln in lines:
        bbox = draw.textbbox((0, 0), ln, font=font, stroke_width=stroke)
        x = (w - (bbox[2] - bbox[0])) // 2
        draw.text(
            (x, y), ln, font=font,
            fill=(255, 255, 255),
            stroke_width=stroke,
            stroke_fill=(0, 0, 0),
        )
        y += line_h

    buf = io.BytesIO()
    # JPEG (not PNG): TikTok's photo-post API only accepts JPEG/WebP, and JPEG
    # keeps slides small. img is already RGB (line 61) so no alpha to flatten.
    img.save(buf, format="JPEG", quality=90)
    return Response(content=buf.getvalue(), media_type="image/jpeg")
