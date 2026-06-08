import os
import random

from pinscrape import Pinterest

_PROXIES = [
    "38.154.203.95:5863:ldnyposi:jii8r0fnggk6",
    "198.105.121.200:6462:ldnyposi:jii8r0fnggk6",
    "64.137.96.74:6641:ldnyposi:jii8r0fnggk6",
    "209.127.138.10:5784:ldnyposi:jii8r0fnggk6",
    "38.154.185.97:6370:ldnyposi:jii8r0fnggk6",
    "84.247.60.125:6095:ldnyposi:jii8r0fnggk6",
    "142.111.67.146:5611:ldnyposi:jii8r0fnggk6",
    "191.96.254.138:6185:ldnyposi:jii8r0fnggk6",
    "31.58.9.4:6077:ldnyposi:jii8r0fnggk6",
    "104.239.107.47:5699:ldnyposi:jii8r0fnggk6",
]

# Lower than the old hardcoded 2s so a single search fits the Vercel function
# timeout; tunable on Cloud Run via env without a code change.
_SLEEP = float(os.environ.get("PINSCRAPE_SLEEP", "1"))


def _proxy_dict():
    host, port, user, pwd = random.choice(_PROXIES).split(":")
    url = f"http://{user}:{pwd}@{host}:{port}"
    return {"http": url, "https": url}


def search(query: str, limit: int = 20) -> list:
    # pinscrape returns `[r.images["orig"].url for r in results]`; on results
    # missing that nested key, `.url` is an empty DotMap, not a string. Keep
    # only real URL strings so the caller can JSON-serialize the list.
    p = Pinterest(proxies=_proxy_dict(), sleep_time=_SLEEP)
    raw = p.search(query, page_size=limit) or []
    urls = [u for u in raw if isinstance(u, str) and u.startswith("http")]
    return urls[:limit]
