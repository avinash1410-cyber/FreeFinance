import json
from pathlib import Path

from .pdf import ingest_sources
from .registry import DATA_DIR
from ..search.index import build_index
from ..search.vector_engine import AnnualReportVectorStore


def main():
    records = ingest_sources()
    output = DATA_DIR / "index"
    output.mkdir(parents=True, exist_ok=True)
    
    # Save raw chunks
    (output / "chunks.json").write_text(json.dumps(records, ensure_ascii=False, indent=2), encoding="utf-8")
    
    # Save sparse index
    (output / "search.json").write_text(json.dumps(build_index(records), ensure_ascii=False), encoding="utf-8")
    
    # Build and save Dense Vector Index
    vector_store = AnnualReportVectorStore()
    vector_store.build_from_chunks(records)
    vector_store.save(str(output / "vector_index.json"))
    
    print("Indexed {} chunks with dense vector embeddings into {}".format(len(records), output))
