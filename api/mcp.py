import json
import os
from http.server import BaseHTTPRequestHandler

import psycopg2

DATABASE_URL = os.environ.get("DATABASE_URL")
RESOURCE_METADATA = "https://slidr-zeta.vercel.app/.well-known/oauth-protected-resource"

TOOLS = [
    {
        "name": "verify_connection",
        "description": "Verify your slidr connection. Returns the authenticated slidr account.",
        "inputSchema": {"type": "object", "properties": {}},
    }
]


def _connect():
    return psycopg2.connect(DATABASE_URL, sslmode="require")


def get_user_id(token):
    if not token:
        return None
    conn = _connect()
    try:
        with conn.cursor() as cur:
            cur.execute(
                'select "userId" from "oauthAccessToken" '
                'where "accessToken" = %s and "accessTokenExpiresAt" > now()',
                (token,),
            )
            row = cur.fetchone()
            return row[0] if row else None
    finally:
        conn.close()


def get_user(user_id):
    conn = _connect()
    try:
        with conn.cursor() as cur:
            cur.execute('select id, email, name from "user" where id = %s', (user_id,))
            row = cur.fetchone()
            if row:
                return {"id": row[0], "email": row[1], "name": row[2]}
            return {"id": user_id}
    finally:
        conn.close()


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
        return get_user_id(token)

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
            name = params.get("name")
            if name == "verify_connection":
                u = get_user(user_id)
                label = u.get("email") or u.get("name") or u.get("id")
                self._send(200, {"jsonrpc": "2.0", "id": mid, "result": {
                    "content": [{"type": "text", "text": f"✅ Connected to slidr as {label}"}]
                }})
                return
            self._send(200, {"jsonrpc": "2.0", "id": mid, "result": {
                "isError": True, "content": [{"type": "text", "text": f"Unknown tool: {name}"}]
            }})
            return

        self._send(200, {"jsonrpc": "2.0", "id": mid, "error": {"code": -32601, "message": f"Method not found: {method}"}})
