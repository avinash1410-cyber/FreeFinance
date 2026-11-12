"""
In-process Vector Search Engine for FreeFinance AI Copilot.
Loads vector embeddings of Annual Reports and performs semantic vector search.
"""
import hashlib
import json
import math
import os
import re
from pathlib import Path
from typing import Dict, List, Optional, Tuple, Any

TOKEN_RE = re.compile(r"[a-z0-9]+(?:'[a-z]+)?", re.I)
VECTOR_INDEX_PATH = Path(__file__).resolve().parent / "data" / "vector_index.json"


class VectorEmbedder:
    def __init__(self, dim: int = 256):
        self.dim = dim

    def _hash_token(self, token: str, seed: int = 0) -> Tuple[int, float]:
        h = int(hashlib.md5(f"{seed}:{token}".encode("utf-8")).hexdigest()[:8], 16)
        index = h % self.dim
        sign = 1.0 if (h // self.dim) % 2 == 0 else -1.0
        return index, sign

    def embed_text(self, text: str, idf_weights: Optional[Dict[str, float]] = None) -> List[float]:
        if not text:
            return [0.0] * self.dim

        tokens = [w.lower() for w in TOKEN_RE.findall(text) if len(w) > 1]
        if not tokens:
            return [0.0] * self.dim

        vec = [0.0] * self.dim
        from collections import Counter
        tf = Counter(tokens)
        for token, count in tf.items():
            weight = (1.0 + math.log(count))
            if idf_weights and token in idf_weights:
                weight *= idf_weights[token]

            idx, sign = self._hash_token(token, seed=42)
            vec[idx] += sign * weight

        for i in range(len(tokens) - 1):
            bigram = f"{tokens[i]}_{tokens[i+1]}"
            idx, sign = self._hash_token(bigram, seed=1337)
            vec[idx] += sign * 0.75

        norm = math.sqrt(sum(x * x for x in vec))
        if norm > 1e-9:
            vec = [x / norm for x in vec]
        return vec


def cosine_similarity(v1: List[float], v2: List[float]) -> float:
    if not v1 or not v2 or len(v1) != len(v2):
        return 0.0
    return max(0.0, min(1.0, sum(a * b for a, b in zip(v1, v2))))


class AnnualReportVectorStore:
    _instance = None

    def __init__(self):
        self.embedder = VectorEmbedder()
        self.chunks: List[Dict[str, Any]] = []
        self.vectors: List[List[float]] = []
        self.idf_weights: Dict[str, float] = {}

    @classmethod
    def get_instance(cls) -> "AnnualReportVectorStore":
        if cls._instance is None:
            cls._instance = cls()
            if VECTOR_INDEX_PATH.exists():
                cls._instance.load_from_disk(str(VECTOR_INDEX_PATH))
        return cls._instance

    def load_from_disk(self, filepath: str) -> None:
        try:
            with open(filepath, "r", encoding="utf-8") as f:
                data = json.load(f)
            self.embedder = VectorEmbedder(dim=data.get("dim", 256))
            self.idf_weights = data.get("idf_weights", {})
            self.chunks = data.get("chunks", [])
            self.vectors = data.get("vectors", [])
        except Exception as e:
            print(f"[VectorStore] Failed to load {filepath}: {e}")

    def search(
        self,
        query: str,
        top_k: int = 3,
        company_slug: Optional[str] = None,
        min_score: float = 0.12
    ) -> List[Dict[str, Any]]:
        if not query or not self.chunks:
            return []

        q_vec = self.embedder.embed_text(query, self.idf_weights)
        q_tokens = set(w.lower() for w in TOKEN_RE.findall(query) if len(w) > 1)

        scored: List[Tuple[float, Dict[str, Any]]] = []

        for chunk, doc_vec in zip(self.chunks, self.vectors):
            chunk_company = chunk.get("company_slug")
            if company_slug and chunk_company and chunk_company != company_slug:
                continue

            vec_sim = cosine_similarity(q_vec, doc_vec)
            doc_tokens = set(w.lower() for w in TOKEN_RE.findall(chunk.get("text", "")))
            lexical_overlap = len(q_tokens.intersection(doc_tokens)) / max(len(q_tokens), 1)

            hybrid_score = (0.70 * vec_sim) + (0.30 * lexical_overlap)

            if hybrid_score >= min_score:
                scored.append((hybrid_score, chunk))

        scored.sort(key=lambda x: x[0], reverse=True)

        results = []
        for score, chunk in scored[:top_k]:
            comp_name = chunk.get("company_name") or chunk.get("title") or "Annual Report"
            page_num = chunk.get("page", 1)
            citation = f"[{comp_name}, Page {page_num}]"

            results.append({
                "id": chunk.get("id"),
                "company_slug": chunk.get("company_slug"),
                "company_name": comp_name,
                "symbol": chunk.get("symbol"),
                "fiscal_year": chunk.get("fiscal_year"),
                "page": page_num,
                "score": round(score, 4),
                "text": chunk.get("text", ""),
                "citation": citation,
                "url": chunk.get("url"),
            })

        return results
