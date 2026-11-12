"""Google News RSS search adapter for a first local research prototype."""

from datetime import datetime, timezone
from email.utils import parsedate_to_datetime
from urllib.parse import urlencode
from xml.etree import ElementTree

import requests

RSS_URL = "https://news.google.com/rss/search"
MAX_RESULTS = 5


def search_news(query, limit=MAX_RESULTS):
    params = {"q": query, "hl": "en-IN", "gl": "IN", "ceid": "IN:en"}
    response = requests.get(
        "{}?{}".format(RSS_URL, urlencode(params)),
        headers={"User-Agent": "FreeFinanceResearchAssistant/0.1"},
        timeout=(3, 8),
    )
    response.raise_for_status()
    if len(response.content) > 1000000:
        raise ValueError("The news feed exceeded the response size limit.")
    root = ElementTree.fromstring(response.content)
    retrieved_at = datetime.now(timezone.utc).isoformat()
    items = []
    for node in root.findall("./channel/item")[:max(1, min(int(limit), MAX_RESULTS))]:
        title = (node.findtext("title") or "").strip()
        link = (node.findtext("link") or "").strip()
        if not title or not link.startswith(("https://", "http://")):
            continue
        source = node.find("source")
        date_text = (node.findtext("pubDate") or "").strip()
        try:
            published_at = parsedate_to_datetime(date_text).astimezone(timezone.utc).isoformat()
        except (TypeError, ValueError, OverflowError):
            published_at = None
        items.append({
            "title": title,
            "url": link,
            "publisher": (source.text or "Google News").strip() if source is not None else "Google News",
            "published_at": published_at,
            "retrieved_at": retrieved_at,
        })
    return items

