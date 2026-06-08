import json
import urllib.request
from bs4 import BeautifulSoup as soup

UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36 Edg/125.0.0.0"


def _get(url, timeout=10):
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.read().decode("utf-8", errors="replace")


def _pinterest_links(body, limit):
    html = soup(body, "html.parser")
    links = []
    for cite in html.select("#b_results cite"):
        text = cite.get_text()
        if "pinterest.com" in text and not any(
            text.startswith(f"{cc}.pinterest") or f"pinterest.{cc}" in text
            for cc in ("in", "co.uk", "co.in", "fr", "de", "es", "pt", "com.au", "ca", "mx")
        ):
            links.append(text)
            if limit and len(links) >= limit:
                break
    return links


def _image_urls_from_page(html_text):
    html = soup(html_text, "html.parser")
    for tag_id in ("__PWS_INITIAL_PROPS__", "__PWS_DATA__"):
        tag = html.find("script", attrs={"id": tag_id})
        if tag:
            break
    else:
        return []
    try:
        data = json.loads(tag.string)
    except Exception:
        return []

    redux = (data.get("initialReduxState") or
             (data.get("props") or {}).get("initialReduxState") or {})
    pins = redux.get("pins") or {}
    urls = []
    for pin in pins.values():
        orig = (pin.get("images") or {}).get("orig")
        if not orig:
            continue
        if isinstance(orig, list):
            urls.extend(i.get("url") for i in orig if i.get("url"))
        elif isinstance(orig, dict) and orig.get("url"):
            urls.append(orig["url"])
    return urls


def search(query: str, limit: int = 20) -> list[str]:
    """Search Pinterest via Bing and return up to `limit` image URLs."""
    keyword = query.replace(" ", "%20")
    bing_url = f"https://www.bing.com/search?q={keyword}%20pinterest&first=1&FORM=PERE&cc=US&setlang=en-US&mkt=en-US"
    try:
        body = _get(bing_url)
    except Exception:
        return []

    pin_links = _pinterest_links(body, limit)
    urls: list[str] = []
    for link in pin_links:
        if len(urls) >= limit:
            break
        try:
            page = _get(f"https://{link}" if not link.startswith("http") else link)
            urls.extend(_image_urls_from_page(page))
        except Exception:
            continue

    return list(dict.fromkeys(u for u in urls if u))[:limit]
