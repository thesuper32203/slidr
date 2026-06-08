import re
from requests import get

_HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
        "AppleWebKit/537.36 (KHTML, like Gecko) "
        "Chrome/125.0.0.0 Safari/537.36"
    )
}


class PinterestImageScraper:
    def scrape_urls(self, key: str, max_images: int, proxies: dict) -> list:
        url = (
            f"https://www.bing.com/images/search"
            f"?q={key.replace(' ', '+')}&first=1&count={min(max_images * 2, 40)}&mkt=en-US"
        )
        try:
            res = get(url, headers=_HEADERS, proxies=proxies, timeout=10)
            res.raise_for_status()
        except Exception:
            return []

        matches = re.findall(r'murl&quot;:&quot;(https?://[^&]+)&quot;', res.text)
        seen, result = set(), []
        for u in matches:
            if u not in seen:
                seen.add(u)
                result.append(u)
            if len(result) >= max_images:
                break
        return result
