import io
import json
import os
import sys
import urllib.request
import uuid
from http.server import BaseHTTPRequestHandler

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _lib import db, storage  # noqa: E402

RESOURCE_METADATA = "https://slidr-zeta.vercel.app/.well-known/oauth-protected-resource"

TOOLS = [
    {
        "name": "verify_connection",
        "description": "Verify your slidr connection. Returns the authenticated slidr account.",
        "inputSchema": {"type": "object", "properties": {}},
    },
    {
        "name": "list_albums",
        "description": "List your slidr albums (picture collections) with how many pictures each contains.",
        "inputSchema": {"type": "object", "properties": {}},
    },
    {
        "name": "get_album_pictures",
        "description": "Get the pictures in one album. Returns each picture's viewable URL.",
        "inputSchema": {
            "type": "object",
            "properties": {"album_id": {"type": "string", "description": "The album's id."}},
            "required": ["album_id"],
        },
    },
    {
        "name": "search_images",
        "description": "Search Pinterest for images matching a query. Returns a list of image URLs you can pass to add_album_images.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "query": {"type": "string", "description": "What to search for, e.g. 'cozy fall coffee recipes'."},
                "limit": {"type": "integer", "description": "Max number of image URLs to return (1–20, default 15)."},
            },
            "required": ["query"],
        },
    },
    {
        "name": "add_album_images",
        "description": "Fetch a batch of image URLs, re-encode them as JPEG, and save them into an album. Returns a summary of how many succeeded.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "album_id": {"type": "string", "description": "The album's id."},
                "image_urls": {
                    "type": "array",
                    "items": {"type": "string"},
                    "description": "List of image URLs to fetch and add (max 20).",
                },
            },
            "required": ["album_id", "image_urls"],
        },
    },
    {
        "name": "create_album",
        "description": "Create a new album (picture collection).",
        "inputSchema": {
            "type": "object",
            "properties": {
                "name": {"type": "string", "description": "Album name."},
                "search_query": {"type": "string", "description": "Optional search query for the album."},
            },
            "required": ["name"],
        },
    },
]


def _text(s):
    return {"content": [{"type": "text", "text": s}]}


def run_tool(name, args, user_id):
    if name == "verify_connection":
        u = db.get_user(user_id) or {"id": user_id}
        return _text(f"✅ Connected to slidr as {u.get('email') or u.get('name') or u.get('id')}")

    if name == "list_albums":
        albums = db.list_albums(user_id) or []
        if not albums:
            return _text("You have 0 albums yet.")
        lines = [f"You have {len(albums)} album(s):"]
        for a in albums:
            q = f" — query: {a['search_query']}" if a.get("search_query") else ""
            lines.append(f"- {a['name']} ({a['image_count']} pictures){q}  [id: {a['id']}]")
        return _text("\n".join(lines))

    if name == "get_album_pictures":
        album_id = (args or {}).get("album_id")
        if not album_id:
            return {"isError": True, **_text("album_id is required.")}
        album = db.get_album(album_id, user_id)
        if not album:
            return {"isError": True, **_text("Album not found.")}
        images = db.get_images(album_id, user_id) or []
        if not images:
            return _text(f'Album "{album["name"]}" has no pictures yet.')
        lines = [f'Album "{album["name"]}" — {len(images)} picture(s):']
        for img in images:
            url = storage.sign_view(img.get("storage_path")) or img.get("source_url") or "(no url)"
            lines.append(f"- {url}")
        return _text("\n".join(lines))

    if name == "search_images":
        from _lib import pinterest
        a = args or {}
        query = (a.get("query") or "").strip()
        if not query:
            return {"isError": True, **_text("query is required.")}
        limit = min(max(int(a.get("limit") or 15), 1), 20)
        urls = pinterest.search(query, limit)
        if not urls:
            return _text("No images found. Try a different query.")
        lines = [f"Found {len(urls)} image(s) for \"{query}\":"] + [f"- {u}" for u in urls]
        return _text("\n".join(lines))

    if name == "add_album_images":
        try:
            from PIL import Image as PilImage
        except ImportError:
            return {"isError": True, **_text("Pillow is not installed.")}
        a = args or {}
        album_id = a.get("album_id")
        urls = a.get("image_urls") or []
        if not album_id:
            return {"isError": True, **_text("album_id is required.")}
        if not urls:
            return {"isError": True, **_text("image_urls is required.")}
        urls = urls[:20]
        album = db.get_album(album_id, user_id)
        if not album:
            return {"isError": True, **_text("Album not found.")}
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
                    db.add_image(album_id, user_id, stored, url)
                    ok += 1
                else:
                    fail += 1
            except Exception:
                fail += 1
        return _text(f"✅ Added {ok} image(s) to \"{album['name']}\". {f'{fail} failed.' if fail else ''}")

    if name == "create_album":
        a = (args or {})
        name_v = (a.get("name") or "").strip()
        if not name_v:
            return {"isError": True, **_text("name is required.")}
        album = db.create_album(user_id, name_v, (a.get("search_query") or "").strip() or None)
        return _text(f'✅ Created album "{album["name"]}" [id: {album["id"]}]')

    return {"isError": True, **_text(f"Unknown tool: {name}")}


class handler(BaseHTTPRequestHandler):
    def _cors(self):
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "*")
        self.send_header("Access-Control-Allow-Headers", "*")
        self.send_header("Access-Control-Expose-Headers", "WWW-Authenticate")

    def _send(self, status, obj, extra=None):
        body = json.dumps(obj).encode()
        self.send_response(status)
        self._cors()
        if extra:
            for k, v in extra.items():
                self.send_header(k, v)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def _unauthorized(self):
        self._send(
            401,
            {"jsonrpc": "2.0", "id": None, "error": {"code": -32001, "message": "Unauthorized"}},
            {"WWW-Authenticate": f'Bearer resource_metadata="{RESOURCE_METADATA}"'},
        )

    def _user_id(self):
        auth = self.headers.get("Authorization", "") or ""
        token = auth[7:].strip() if auth.lower().startswith("bearer ") else None
        return db.user_id_for_token(token)

    def do_OPTIONS(self):
        self.send_response(204)
        self._cors()
        self.end_headers()

    def do_DELETE(self):
        self.send_response(204)
        self._cors()
        self.end_headers()

    def do_GET(self):
        if not self._user_id():
            self._unauthorized()
            return
        self._send(405, {"jsonrpc": "2.0", "id": None, "error": {"code": -32600, "message": "Use POST"}})

    def do_POST(self):
        user_id = self._user_id()
        if not user_id:
            self._unauthorized()
            return

        length = int(self.headers.get("Content-Length", 0) or 0)
        raw = self.rfile.read(length) if length else b""
        try:
            msg = json.loads(raw) if raw else {}
        except Exception:
            self._send(400, {"jsonrpc": "2.0", "id": None, "error": {"code": -32700, "message": "Parse error"}})
            return

        mid = msg.get("id")
        method = msg.get("method")
        params = msg.get("params") or {}

        if method == "initialize":
            self._send(200, {"jsonrpc": "2.0", "id": mid, "result": {
                "protocolVersion": params.get("protocolVersion", "2025-06-18"),
                "capabilities": {"tools": {}},
                "serverInfo": {"name": "slidr", "version": "1.0.0"},
            }})
            return

        if method and method.startswith("notifications/"):
            self.send_response(202)
            self._cors()
            self.end_headers()
            return

        if method == "tools/list":
            self._send(200, {"jsonrpc": "2.0", "id": mid, "result": {"tools": TOOLS}})
            return

        if method == "tools/call":
            try:
                result = run_tool(params.get("name"), params.get("arguments") or {}, user_id)
            except Exception as e:
                result = {"isError": True, "content": [{"type": "text", "text": f"Tool error: {e}"}]}
            self._send(200, {"jsonrpc": "2.0", "id": mid, "result": result})
            return

        self._send(200, {"jsonrpc": "2.0", "id": mid, "error": {"code": -32601, "message": f"Method not found: {method}"}})
