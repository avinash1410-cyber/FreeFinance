import math
import re
from collections import Counter


TOKEN_RE = re.compile(r"[a-z][a-z0-9]+", re.I)


def tokenize(text):
    return [word.lower() for word in TOKEN_RE.findall(text or "") if len(word) > 1]


def build_index(records):
    documents = []
    df = Counter()
    for record in records:
        terms = Counter(tokenize(record["text"]))
        df.update(terms.keys())
        documents.append({"id": record["id"], "terms": terms})
    total = max(len(documents), 1)
    return {"document_frequency": dict(df), "document_count": total, "documents": documents}


def search(query, records, top_k=4, company_slug=None, index=None):
    index = index or build_index(records)
    query_terms = set(tokenize(query))
    if not query_terms:
        return []
    by_id = {record["id"]: record for record in records}
    scored = []
    for document in index["documents"]:
        record = by_id[document["id"]]
        if company_slug and record.get("company_slug") not in (None, company_slug):
            continue
        terms = document["terms"]
        score = 0.0
        for term in query_terms:
            tf = terms.get(term, 0)
            if tf:
                idf = math.log(1 + index["document_count"] / (1 + index["document_frequency"].get(term, 0)))
                score += (1 + math.log(tf)) * idf
        if score:
            scored.append((score / math.sqrt(max(sum(terms.values()), 1)), record))
    return [record for _, record in sorted(scored, key=lambda item: item[0], reverse=True)[:top_k]]
