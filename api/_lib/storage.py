import json
import os
import urllib.request

SUPABASE_URL = os.environ.get("SUPABASE_URL")
SERVICE_KEY = os.environ.get("SUPABASE_SERVICE_ROLE_KEY")
BUCKET = "slidr-media"


def sign_view(path, expires=3600):
    """Return a signed view URL for a private storage object, or None."""
    if not (SUPABASE_URL and SERVICE_KEY and path):
        return None
    url = f"{SUPABASE_URL}/storage/v1/object/sign/{BUCKET}/{path}"
    data = json.dumps({"expiresIn": expires}).encode()
    req = urllib.request.Request(
        url,
        data=data,
        method="POST",
        headers={
            "Authorization": f"Bearer {SERVICE_KEY}",
            "Content-Type": "application/json",
        },
    )
    try:
        with urllib.request.urlopen(req, timeout=10) as resp:
            body = json.loads(resp.read())
        signed = body.get("signedURL") or body.get("signedUrl")
        return f"{SUPABASE_URL}/storage/v1{signed}" if signed else None
    except Exception:
        return None
