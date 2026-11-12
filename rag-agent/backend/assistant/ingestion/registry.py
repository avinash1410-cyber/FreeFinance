import json
import os
from pathlib import Path


DATA_DIR = Path(os.environ.get("RAG_DATA_DIR", Path(__file__).resolve().parents[3] / "data"))
MANIFEST_PATH = DATA_DIR / "sources" / "manifest.json"


def load_manifest(path=MANIFEST_PATH):
    with Path(path).open(encoding="utf-8") as handle:
        return json.load(handle)
