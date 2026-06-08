import os
import sys

from fastapi import FastAPI, Header, HTTPException, Query
from fastapi.responses import JSONResponse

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
