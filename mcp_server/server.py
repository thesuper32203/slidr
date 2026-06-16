import io
import os
import random
import sys

import requests as req_lib
from fastapi import FastAPI, Header, HTTPException, Query
from fastapi.responses import JSONResponse, Response
from PIL import Image, ImageDraw, ImageFont
from pydantic import BaseModel

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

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
    # Imported lazily so /render can run without pinscrape/opencv (heavy native
    # deps) installed locally; the Cloud Run image still bundles them.
    from _lib import pinterest
    try:
        urls = pinterest.search(q, limit)
    except Exception:
        # Never 500 — the caller treats an empty list as "no images found".
        return JSONResponse([], status_code=200)
    return JSONResponse(urls or [])


class RenderRequest(BaseModel):
    image_url: str
    text: str
    # Position of this slide in its slideshow. When provided, the caption's
    # vertical anchor varies per slide (slide 0 stays high; later slides drop
    # to a random spot within a band bounded by the text height so long
    # captions never clip). When None, the legacy fixed anchor is used.
    slide_index: int | None = None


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

    # Normalize to TikTok's 9:16 frame (1080x1920) before drawing: scale the
    # source to fill the frame, then center-crop the overflow (cover). This
    # keeps captions positioned consistently across differently-sized sources.
    TARGET_W, TARGET_H = 1080, 1920
    sw, sh = img.size
    scale = max(TARGET_W / sw, TARGET_H / sh)
    rw, rh = round(sw * scale), round(sh * scale)
    img = img.resize((rw, rh), Image.LANCZOS)
    left = (rw - TARGET_W) // 2
    top = (rh - TARGET_H) // 2
    img = img.crop((left, top, left + TARGET_W, top + TARGET_H))

    w, h = img.size

    draw = ImageDraw.Draw(img)

    font_size = max(28, w // 15)
    # load_default() ignores font_size (fixed ~11px bitmap), so a fallback to it
    # silently breaks sizing. Try the installed DejaVu bold by absolute path and
    # by name before giving up.
    font = None
    font_path = None
    _here = os.path.dirname(os.path.abspath(__file__))
    for fp in (
        os.path.join(_here, "fonts", "TikTokSans.ttf"),
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
        "DejaVuSans-Bold.ttf",
    ):
        try:
            font = ImageFont.truetype(fp, font_size)
            # TikTokSans is a variable font; select the Bold weight by name.
            try:
                font.set_variation_by_name("Bold")
            except Exception:
                pass
            font_path = fp
            break
        except Exception:
            continue
    if font is None:
        font = ImageFont.load_default()

    def _resize_font(_old, size):
        # Reload the same face at a new size for the fit-to-frame loop; falls
        # back to the existing font if it's the non-scalable bitmap default.
        if font_path is None:
            return _old
        f = ImageFont.truetype(font_path, size)
        try:
            f.set_variation_by_name("Bold")
        except Exception:
            pass
        return f

    # Caption layout: bold white text, left-aligned, anchored in the upper
    # portion of the frame, with a soft drop shadow (no hard outline) for
    # legibility on busy photos. Matches the reference TikTok slideshow style.
    margin_x = round(w * 0.06)

    # Word-wrap to 82% image width, left-aligned.
    wrap_w = w * 0.82
    min_top = round(h * 0.12) + 10
    band_h = round(h * 0.80) - min_top  # vertical space available for the block

    # A caption can carry an optional subtitle: the first blank line splits the
    # big title (above) from a smaller subtitle (below). No blank line means the
    # whole caption is a title — identical to the legacy single-tier behavior.
    normalized = body.text.replace("\r\n", "\n")
    title_part, _, subtitle_part = normalized.partition("\n\n")
    title_words = title_part.split()
    sub_words = subtitle_part.split()

    def _wrap(_words, _font):
        # Wrap a word list to wrap_w; returns (lines, overflow) where overflow
        # flags a single unbreakable word wider than the frame so the caller
        # shrinks the font rather than running text off the edge.
        lines, line, overflow = [], [], False
        for word in _words:
            test = " ".join(line + [word])
            bbox = draw.textbbox((0, 0), test, font=_font)
            if bbox[2] - bbox[0] > wrap_w and line:
                lines.append(" ".join(line))
                line = [word]
            else:
                line.append(word)
            wb = draw.textbbox((0, 0), word, font=_font)
            if wb[2] - wb[0] > wrap_w:
                overflow = True
        if line:
            lines.append(" ".join(line))
        return lines, overflow

    # Fit-to-frame: shrink the title font (subtitle tracks it at 0.62x) until no
    # line leaks past the right edge and the combined title + gap + subtitle
    # block fits inside the band. Guarantees the whole unit never leaves the photo.
    while True:
        title_line_h = round(font_size * 1.32)
        title_lines, t_over = _wrap(title_words, font)

        if sub_words:
            sub_size = max(22, round(font_size * 0.5))
            sub_font = _resize_font(font, sub_size)
            sub_line_h = round(sub_size * 1.32)
            gap = round(font_size * 0.5)
            sub_lines, s_over = _wrap(sub_words, sub_font)
        else:
            sub_size, sub_font, sub_line_h, gap = 0, None, 0, 0
            sub_lines, s_over = [], False

        block_h = len(title_lines) * title_line_h + gap + len(sub_lines) * sub_line_h
        if (not t_over and not s_over and block_h <= band_h) or font_size <= 28:
            break
        font_size = max(28, round(font_size * 0.92))
        font = _resize_font(font, font_size)

    shadow = max(2, font_size // 22)
    max_top = round(h * 0.80) - block_h
    if max_top < min_top:
        max_top = min_top
    center_top = round((h - block_h) / 2)
    if body.slide_index == 0:
        # First slide: always vertically centered (left-middle), left align is
        # the default for every slide via margin_x.
        top_y = max(min_top, min(max_top, center_top))
    elif body.slide_index is None:
        # Legacy path anchors high.
        top_y = round(h * 0.22)
    else:
        # Random, but kept near the center so captions never sit too high or low.
        jitter = round(h * 0.10)
        lo = max(min_top, center_top - jitter)
        hi = min(max_top, center_top + jitter)
        if hi < lo:
            lo, hi = min(lo, hi), max(lo, hi)
        top_y = random.randint(lo, hi)

    y = top_y
    for ln in title_lines:
        draw.text((margin_x + shadow, y + shadow), ln, font=font, fill=(0, 0, 0))
        draw.text((margin_x, y), ln, font=font, fill=(255, 255, 255))
        y += title_line_h
    if sub_lines:
        y += gap
        sub_shadow = max(2, sub_size // 22)
        for ln in sub_lines:
            draw.text((margin_x + sub_shadow, y + sub_shadow), ln, font=sub_font, fill=(0, 0, 0))
            draw.text((margin_x, y), ln, font=sub_font, fill=(255, 255, 255))
            y += sub_line_h

    buf = io.BytesIO()
    # JPEG (not PNG): TikTok's photo-post API only accepts JPEG/WebP, and JPEG
    # keeps slides small. img is already RGB (line 61) so no alpha to flatten.
    img.save(buf, format="JPEG", quality=90)
    return Response(content=buf.getvalue(), media_type="image/jpeg")
