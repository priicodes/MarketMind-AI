
import re
import html
import urllib.parse
import urllib.request
import urllib.error
import xml.etree.ElementTree as ET

from collections import Counter
from datetime import datetime, timezone
from typing import Any

from sklearn.feature_extraction.text import TfidfVectorizer


POSITIVE_WORDS = {
    "beat", "beats", "bullish", "buy", "gain", "gains", "growth",
    "grew", "higher", "high", "improve", "improved", "increase",
    "increased", "innovation", "outperform", "profit", "profitable",
    "rally", "record", "recovery", "rise", "rises", "rose",
    "strong", "surge", "upgrade", "upgraded", "upside", "win",
    "positive", "success", "successfully", "dividend"
}

NEGATIVE_WORDS = {
    "bearish", "decline", "declines", "decrease", "decreased",
    "default", "downgrade", "downgraded", "drop", "drops",
    "fall", "falls", "fell", "fraud", "loss", "losses",
    "lower", "low", "negative", "outlook", "penalty",
    "plunge", "plunges", "recession", "risk", "sell",
    "slump", "slumps", "weak", "weaker", "warning",
    "crash", "crisis", "debt", "layoff", "layoffs"
}


def clean_text(value: str) -> str:
    """Remove HTML tags, decode entities and normalize whitespace."""
    value = html.unescape(value or "")
    value = re.sub(r"<[^>]+>", " ", value)
    value = re.sub(r"\s+", " ", value)
    return value.strip()


def analyze_sentiment(text: str) -> dict[str, Any]:
    """Traditional rule-based financial sentiment analysis."""

    words = re.findall(r"[a-zA-Z]+", text.lower())

    positive_count = sum(word in POSITIVE_WORDS for word in words)
    negative_count = sum(word in NEGATIVE_WORDS for word in words)

    score = positive_count - negative_count

    if score > 0:
        label = "Positive"
    elif score < 0:
        label = "Negative"
    else:
        label = "Neutral"

    total = positive_count + negative_count
    confidence = round(abs(score) / total, 2) if total else 0.0

    return {
        "label": label,
        "score": score,
        "positive_words": positive_count,
        "negative_words": negative_count,
        "confidence": confidence,
        "method": "Financial lexicon baseline"
    }


def extract_keywords(
    texts: list[str],
    limit: int = 12
) -> list[dict[str, Any]]:
    """Extract keywords using TF-IDF."""

    usable_texts = [
        clean_text(text)
        for text in texts
        if clean_text(text)
    ]

    if not usable_texts:
        return []

    try:
        vectorizer = TfidfVectorizer(
            stop_words="english",
            max_features=100,
            ngram_range=(1, 2),
            token_pattern=r"(?u)\b[a-zA-Z][a-zA-Z]+\b"
        )

        matrix = vectorizer.fit_transform(usable_texts)
        scores = matrix.mean(axis=0).A1
        terms = vectorizer.get_feature_names_out()

        ranked = sorted(
            zip(terms, scores),
            key=lambda item: item[1],
            reverse=True
        )

        return [
            {
                "keyword": term,
                "score": round(float(score), 4)
            }
            for term, score in ranked[:limit]
        ]

    except ValueError:
        return []


def fetch_google_news(
    query: str,
    limit: int = 20
) -> list[dict[str, Any]]:
    """Fetch financial news from Google News RSS."""

    params = urllib.parse.urlencode({
        "q": f"{query} stock market finance",
        "hl": "en-IN",
        "gl": "IN",
        "ceid": "IN:en"
    })

    url = f"https://news.google.com/rss/search?{params}"

    request = urllib.request.Request(
        url,
        headers={
            "User-Agent": "Mozilla/5.0 MarketMindAI/1.0"
        }
    )

    try:
        with urllib.request.urlopen(request, timeout=15) as response:
            xml_data = response.read()

        root = ET.fromstring(xml_data)
        articles = []

        for item in root.findall(".//item")[:limit]:

            title = clean_text(item.findtext("title", ""))
            description = clean_text(
                item.findtext("description", "")
            )

            link = item.findtext("link", "")
            published = item.findtext("pubDate", "")

            source_element = item.find("source")

            source = (
                clean_text(source_element.text or "")
                if source_element is not None
                else "Google News"
            )

            if not title:
                continue

            sentiment = analyze_sentiment(
                f"{title}. {description}"
            )

            articles.append({
                "title": title,
                "description": description,
                "source": source,
                "published_at": published,
                "url": link,
                "sentiment": sentiment["label"],
                "sentiment_score": sentiment["score"],
                "sentiment_confidence": sentiment["confidence"]
            })

        return articles

    except (
        urllib.error.URLError,
        TimeoutError,
        ET.ParseError,
        OSError
    ) as exc:
        raise RuntimeError(
            f"Unable to retrieve news from Google News RSS: {exc}"
        ) from exc


def get_news_intelligence(
    query: str = "stock market",
    limit: int = 20
) -> dict[str, Any]:
    """Generate financial news, sentiment and TF-IDF analytics."""

    query = query.strip() or "stock market"
    limit = max(1, min(limit, 50))

    articles = fetch_google_news(query, limit)

    sentiment_counts = Counter(
        article["sentiment"] for article in articles
    )

    article_texts = [
        f'{article["title"]} {article["description"]}'
        for article in articles
    ]

    keywords = extract_keywords(article_texts)

    total = len(articles)

    return {
        "query": query,
        "total_articles": total,
        "sentiment_summary": {
            "positive": sentiment_counts.get("Positive", 0),
            "negative": sentiment_counts.get("Negative", 0),
            "neutral": sentiment_counts.get("Neutral", 0)
        },
        "keywords": keywords,
        "articles": articles,
        "data_status": "LIVE_RSS" if total else "NO_RESULTS",
        "sentiment_method": "Traditional financial lexicon",
        "keyword_method": "TF-IDF",
        "generated_at": datetime.now(timezone.utc).isoformat()
    }
