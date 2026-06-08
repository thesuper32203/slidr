"""
Vendored from https://github.com/iamatulsingh/pinterest-image-scrap
cv2/numpy removed — only URL extraction path is used (no download/dedup).
"""
import json
import os
from concurrent.futures import ThreadPoolExecutor

from bs4 import BeautifulSoup as soup
from pydotmap import DotMap
from requests import get


class PinterestImageScraper:
    def __init__(self):
        self.json_data_list = []
        self.unique_img = []

    @staticmethod
    def get_pinterest_links(body, max_images: int):
        searched_urls = []
        html = soup(body, "html.parser")
        links = html.select("#b_results cite")
        for link in links:
            link = link.text
            if "pinterest" in link:
                searched_urls.append(link)
                if max_images is not None and max_images == len(searched_urls):
                    break
        return searched_urls

    def get_source(self, url: str, proxies: dict) -> None:
        try:
            res = get(url, proxies=proxies, timeout=10)
        except Exception:
            return
        html = soup(res.text, "html.parser")
        json_data = html.find_all("script", attrs={"id": "__PWS_INITIAL_PROPS__"})
        if not json_data:
            json_data = html.find_all("script", attrs={"id": "__PWS_DATA__"})
        self.json_data_list.append(json.loads(json_data[0].string) if json_data else {})

    def save_image_url(self, max_images: int) -> list:
        url_list = []
        for js in self.json_data_list:
            try:
                data = DotMap(js)
                if not data.initialReduxState and not data.props:
                    return []
                pins = (
                    data.initialReduxState.pins
                    if data.initialReduxState
                    else data.props.initialReduxState.pins
                )
                urls = [
                    i.get("url")
                    if isinstance(pins[pin].images.get("orig"), list)
                    else pins[pin].images.get("orig").get("url")
                    for pin in pins
                    for i in (
                        pins[pin].images.get("orig")
                        if isinstance(pins[pin].images.get("orig"), list)
                        else [pins[pin].images.get("orig")]
                    )
                ]
                url_list.extend(urls)
                if max_images is not None and len(url_list) >= max_images:
                    return list(set(url_list))
            except Exception:
                continue
        return list(set(url_list))

    @staticmethod
    def start_scraping(max_images, key=None, proxies={}):
        assert key is not None, "Please provide keyword for searching images"
        keyword = f"{key} pinterest".replace("+", "%20")
        url = f"https://www.bing.com/search?q={keyword}&first=1&FORM=PERE&cc=US&setlang=en-US&mkt=en-US"
        res = get(
            url,
            proxies=proxies,
            headers={
                "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36 Edg/125.0.0.0"
            },
        )
        searched_urls = PinterestImageScraper.get_pinterest_links(res.content, max_images)
        return searched_urls, key.replace(" ", "_")

    def scrape_urls(self, key: str, max_images: int, proxies: dict) -> list:
        """Main entry: returns image URLs for a keyword without downloading."""
        searched_urls, _ = self.start_scraping(max_images=max_images, key=key, proxies=proxies)
        self.json_data_list = []
        self.unique_img = []

        with ThreadPoolExecutor(max_workers=5) as executor:
            executor.map(lambda u: self.get_source(u, proxies), searched_urls)

        return self.save_image_url(max_images)
