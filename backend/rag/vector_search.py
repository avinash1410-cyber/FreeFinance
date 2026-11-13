"""
Dense Neural Vector Search Engine for FreeFinance AI Copilot.
Combines:
1. PostgreSQL pgvector native HNSW vector index with CosineDistance.
2. FastEmbed (sentence-transformers/all-MiniLM-L6-v2, 384-dimensional dense neural embeddings).
3. In-memory JSON fallback if database is offline.
"""
import json
import logging
import math
import os
import re
from pathlib import Path
from typing import Dict, List, Optional, Tuple, Any

logger = logging.getLogger(__name__)

TOKEN_RE = re.compile(r"[a-z0-9]+(?:'[a-z]+)?", re.I)
VECTOR_INDEX_PATH = Path(__file__).resolve().parent / "data" / "vector_index.json"


class DenseNeuralEmbedder:
    _instance = None
    _model = None

    @classmethod
    def get_model(cls):
        if cls._model is None:
            try:
                from fastembed import TextEmbedding
                cls._model = TextEmbedding(model_name="sentence-transformers/all-MiniLM-L6-v2")
            except Exception as e:
                logger.warning(f"[DenseEmbedder] Could not load fastembed all-MiniLM-L6-v2: {e}")
                cls._model = None
        return cls._model

    @classmethod
    def embed_query(cls, text: str) -> Optional[List[float]]:
        model = cls.get_model()
        if not model or not text:
            return None
        try:
            embeddings = list(model.embed([text]))
            if embeddings:
                emb = embeddings[0]
                return emb.tolist() if hasattr(emb, "tolist") else list(emb)
        except Exception as e:
            logger.error(f"[DenseEmbedder] Inference error: {e}")
        return None


def cosine_similarity(v1: List[float], v2: List[float]) -> float:
    if not v1 or not v2 or len(v1) != len(v2):
        return 0.0
    return max(0.0, min(1.0, sum(a * b for a, b in zip(v1, v2))))


class AnnualReportVectorStore:
    _instance = None

    def __init__(self):
        self.chunks: List[Dict[str, Any]] = []
        self.vectors: List[List[float]] = []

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
            self.chunks = data.get("chunks", [])
            self.vectors = data.get("vectors", [])
        except Exception as e:
            logger.warning(f"[VectorStore] Failed to load {filepath}: {e}")

    def search(
        self,
        query: str,
        top_k: int = 3,
        company_slug: Optional[str] = None,
        min_score: float = 0.20
    ) -> List[Dict[str, Any]]:
        if not query:
            return []

        # 1. Primary Path: PostgreSQL pgvector with HNSW index & all-MiniLM-L6-v2
        try:
            from stock.models import StockAnnualReportChunk
            from pgvector.django import CosineDistance

            q_vec = DenseNeuralEmbedder.embed_query(query)
            if q_vec and StockAnnualReportChunk.objects.exists():
                qs = StockAnnualReportChunk.objects.annotate(
                    distance=CosineDistance('embedding', q_vec)
                )
                if company_slug:
                    qs = qs.filter(company_slug=company_slug)

                qs = qs.order_by('distance')[:top_k]

                results = []
                for chunk in qs:
                    score = 1.0 - float(chunk.distance)
                    if score < min_score:
                        continue

                    results.append({
                        "id": chunk.id,
                        "company_slug": chunk.company_slug,
                        "company_name": chunk.company_name,
                        "symbol": chunk.symbol,
                        "fiscal_year": chunk.fiscal_year,
                        "page": chunk.page,
                        "score": round(score, 4),
                        "text": chunk.text,
                        "citation": chunk.citation,
                        "url": chunk.url,
                    })

                if results:
                    return results
        except Exception as e:
            logger.warning(f"[PgVector] Fallback to in-memory index: {e}")

        # 2. Fallback Path: In-memory dense index
        if not self.chunks or not self.vectors:
            return []

        q_vec = DenseNeuralEmbedder.embed_query(query)
        if not q_vec:
            return []

        scored: List[Tuple[float, Dict[str, Any]]] = []
        for chunk, doc_vec in zip(self.chunks, self.vectors):
            if company_slug and chunk.get("company_slug") != company_slug:
                continue

            sim = cosine_similarity(q_vec, doc_vec)
            if sim >= min_score:
                scored.append((sim, chunk))

        scored.sort(key=lambda x: x[0], reverse=True)

        results = []
        for score, chunk in scored[:top_k]:
            comp_name = chunk.get("company_name") or chunk.get("title") or "Annual Report"
            page_num = chunk.get("page", 1)
            citation = chunk.get("citation") or f"[{comp_name}, Page {page_num}]"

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
