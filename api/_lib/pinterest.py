import random
from .pinterest_scraper import PinterestImageScraper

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


def _proxy_dict():
    host, port, user, pwd = random.choice(_PROXIES).split(":")
    url = f"http://{user}:{pwd}@{host}:{port}"
    return {"http": url, "https": url}


def search(query: str, limit: int = 20) -> list:
    scraper = PinterestImageScraper()
    return scraper.scrape_urls(key=query, max_images=limit, proxies=_proxy_dict())
