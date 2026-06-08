import io
import os
import sys
import uuid
from contextvars import ContextVar

import uvicorn
from fastmcp import FastMCP
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.middleware.cors import CORSMiddleware
from starlette.responses import JSONResponse, Response

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _lib import db, storage, pinterest  # noqa: E402

# ---------------------------------------------------------------------------
# Server
# ---------------------------------------------------------------------------

mcp = FastMCP(
    name="slidr",
    instructions="""
    Slidr helps you build TikTok photo slideshows.

    Typical workflow:
    1. Call list_albums to see existing image collections.
    2. If no suitable album exists, call create_album.
    3. Call search_images to find Pinterest images for a topic.
    4. Call add_album_images with the album id and the returned URLs.
    5. Call get_album_pictures to confirm the images were saved.

    Always reuse an existing album when the topic matches — search_images is
    the only step that costs proxy requests, so avoid repeating it.
    """,
)

# ---------------------------------------------------------------------------
# Auth — Bearer token → user_id via ContextVar
# ---------------------------------------------------------------------------

_user_id_var: ContextVar[str | None] = ContextVar("user_id", default=None)

RESOURCE_METADATA = "https://slidr-zeta.vercel.app/.well-known/oauth-protected-resource"

# Public RFC 9728 metadata so clients that probe the well-known path directly
# (instead of following the 401 WWW-Authenticate header) can still discover the
# authorization server. Mirrors what the Vercel auth app serves.
PROTECTED_RESOURCE = {
    "resource": "https://slidr-zeta.vercel.app",
    "authorization_servers": ["https://slidr-zeta.vercel.app"],
}


def _uid() -> str:
    uid = _user_id_var.get()
    if not uid:
        raise RuntimeError("Not authenticated")
    return uid


class BearerAuthMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request, call_next):
        path = request.url.path
        if path.startswith("/.well-known/oauth-protected-resource"):
            return JSONResponse(PROTECTED_RESOURCE)
        if path.startswith("/.well-known/"):
            return await call_next(request)
        auth = request.headers.get("Authorization", "")
        token = auth[7:].strip() if auth.lower().startswith("bearer ") else None
        user_id = db.user_id_for_token(token) if token else None
        if not user_id:
            return Response(
                '{"error":"Unauthorized"}',
                status_code=401,
                media_type="application/json",
                headers={
                    "WWW-Authenticate": f'Bearer resource_metadata="{RESOURCE_METADATA}"',
                },
            )
        tok = _user_id_var.set(user_id)
        try:
            return await call_next(request)
        finally:
            _user_id_var.reset(tok)


# ---------------------------------------------------------------------------
# Tools
# ---------------------------------------------------------------------------

@mcp.tool()
def verify_connection() -> str:
    """
    Verify that your slidr credentials are working.

    Returns the email or name of the authenticated account. Call this first
    to confirm the MCP connection is healthy before doing any other work.
    """
    u = db.get_user(_uid()) or {"id": _uid()}
    return f"✅ Connected to slidr as {u.get('email') or u.get('name') or u.get('id')}"


@mcp.tool()
def list_albums() -> str:
    """
    List all your slidr albums (image collections).

    Returns each album's name, picture count, optional search query, and id.
    Check this before creating a new album — reuse an existing one when the
    topic already matches.
    """
    albums = db.list_albums(_uid()) or []
    if not albums:
        return "You have 0 albums yet."
    lines = [f"You have {len(albums)} album(s):"]
    for a in albums:
        q = f" — query: {a['search_query']}" if a.get("search_query") else ""
        lines.append(f"- {a['name']} ({a['image_count']} pictures){q}  [id: {a['id']}]")
    return "\n".join(lines)


@mcp.tool()
def create_album(name: str, search_query: str = "") -> str:
    """
    Create a new image collection (album).

    Args:
        name: A descriptive name for the album, e.g. 'cozy fall coffee'.
        search_query: Optional — the Pinterest search term used to populate
                      this album. Stored for reference; does not trigger a search.

    Returns the new album's id, which you pass to add_album_images.
    """
    album = db.create_album(_uid(), name.strip(), search_query.strip() or None)
    return f'✅ Created album "{album["name"]}" [id: {album["id"]}]'


@mcp.tool()
def get_album_pictures(album_id: str) -> str:
    """
    Get all pictures saved in an album.

    Args:
        album_id: The id returned by list_albums or create_album.

    Returns signed viewable URLs for each image (valid for 1 hour).
    """
    album = db.get_album(album_id, _uid())
    if not album:
        raise ValueError("Album not found.")
    images = db.get_images(album_id, _uid()) or []
    if not images:
        return f'Album "{album["name"]}" has no pictures yet.'
    lines = [f'Album "{album["name"]}" — {len(images)} picture(s):']
    for img in images:
        url = storage.sign_view(img.get("storage_path")) or img.get("source_url") or "(no url)"
        lines.append(f"- {url}")
    return "\n".join(lines)


@mcp.tool()
def search_images(query: str, limit: int = 15) -> str:
    """
    Search Pinterest for images matching a topic and return their URLs.

    The returned URLs are meant to be passed directly to add_album_images —
    do not display them to the user as a list; just pipe them into the next call.

    Before calling this, check list_albums. If a matching album already has
    pictures, offer to reuse those (free) instead of fetching fresh ones.

    Args:
        query: What to search for, e.g. 'cozy fall coffee aesthetic'.
               Use descriptive lifestyle phrases — they surface better Pinterest results
               than technical terms.
        limit: Number of images to return, 1–20. Default 15.

    Returns image URLs on success, or a message if none were found.
    """
    limit = min(max(int(limit), 1), 20)
    urls = pinterest.search(query, limit)
    if not urls:
        return "No images found. Try a more descriptive lifestyle phrase."
    lines = [f"Found {len(urls)} image(s) for \"{query}\":"] + [f"- {u}" for u in urls]
    return "\n".join(lines)


@mcp.tool()
def add_album_images(album_id: str, image_urls: list[str]) -> str:
    """
    Download a batch of image URLs, re-encode them as JPEG (strips EXIF),
    and save them into an album.

    Call this immediately after search_images — pass the album id and the
    full list of URLs returned. No need to filter or deduplicate first.

    Args:
        album_id: The id of the album to save images into.
        image_urls: List of image URLs to fetch and store. Max 20 per call.

    Returns a summary of how many images were saved and how many failed.
    """
    from PIL import Image as PilImage
    import urllib.request

    album = db.get_album(album_id, _uid())
    if not album:
        raise ValueError("Album not found.")

    urls = image_urls[:20]
    ok, fail = 0, 0
    for url in urls:
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "slidr/1.0"})
            with urllib.request.urlopen(req, timeout=10) as resp:
                raw = resp.read()
            img = PilImage.open(io.BytesIO(raw)).convert("RGB")
            buf = io.BytesIO()
            img.save(buf, format="JPEG", quality=85)
            path = f"albums/{album_id}/{uuid.uuid4().hex}.jpg"
            stored = storage.upload_bytes(path, buf.getvalue())
            if stored:
                db.add_image(album_id, _uid(), stored, url)
                ok += 1
            else:
                fail += 1
        except Exception:
            fail += 1

    return f'✅ Added {ok} image(s) to "{album["name"]}".{f" {fail} failed." if fail else ""}'


# ---------------------------------------------------------------------------
# Entrypoint
# ---------------------------------------------------------------------------

if __name__ == "__main__":
    app = mcp.http_app(path="/mcp")
    app.add_middleware(BearerAuthMiddleware)
    app.add_middleware(
        CORSMiddleware,
        allow_origins=["*"],
        allow_methods=["*"],
        allow_headers=["*"],
        expose_headers=["WWW-Authenticate", "Mcp-Session-Id"],
    )
    uvicorn.run(app, host="0.0.0.0", port=int(os.environ.get("PORT", 8080)))
