import re


def summarize_excerpt(text, query, max_sentences=4):
    """Extract relevant visible-page sentences without calling a model."""
    sentences = [
        re.sub(r"\s+", " ", sentence).strip()
        for sentence in re.split(r"(?<=[.!?])\s+|\n+", text or "")
    ]
    sentences = [sentence for sentence in sentences if 45 <= len(sentence) <= 500]
    if not sentences:
        return []
    query_terms = {
        term.lower() for term in re.findall(r"[a-zA-Z0-9]+", query or "") if len(term) > 2
    }
    scored = []
    for index, sentence in enumerate(sentences):
        words = {word.lower() for word in re.findall(r"[a-zA-Z0-9]+", sentence)}
        score = len(query_terms.intersection(words))
        scored.append((score, index, sentence))
    if any(item[0] for item in scored):
        scored.sort(key=lambda item: (-item[0], item[1]))
        chosen = sorted(scored[:max_sentences], key=lambda item: item[1])
    else:
        chosen = scored[:max_sentences]
    return [item[2] for item in chosen]

