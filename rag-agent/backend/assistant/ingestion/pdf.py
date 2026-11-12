import hashlib
import re
from pathlib import Path

from pypdf import PdfReader

from .registry import DATA_DIR, load_manifest


def _clean_page(text, company_report=False):
    text = (text or "").replace("\x00", " ")
    lines = [re.sub(r"\s+", " ", line).strip() for line in text.splitlines()]
    lines = [line for line in lines if line]
    # Retain full financial narrative, including figures, percentages, and currencies
    return "\n".join(lines)


def _chunks(text, size=1100, overlap=140):
    text = re.sub(r"\s+", " ", text).strip()
    chunks = []
    start = 0
    while start < len(text):
        end = min(start + size, len(text))
        if end < len(text):
            boundary = text.rfind(". ", start + size // 2, end)
            if boundary > start:
                end = boundary + 1
        part = text[start:end].strip()
        if len(part) >= 80:
            chunks.append(part)
        if end >= len(text):
            break
        start = max(end - overlap, start + 1)
    return chunks


def ingest_sources(manifest_path=None):
    manifest = load_manifest(manifest_path) if manifest_path else load_manifest()
    records = []
    for source in manifest["sources"]:
        path = DATA_DIR / "sources" / source["path"]
        if not path.is_file():
            raise FileNotFoundError("Source PDF is missing: {}".format(path))
        reader = PdfReader(str(path))
        pages = source["include_pages"]
        page_numbers = range(1, len(reader.pages) + 1) if pages == "all" else pages
        digest = hashlib.sha256(path.read_bytes()).hexdigest()
        for page_number in page_numbers:
            if page_number < 1 or page_number > len(reader.pages):
                raise ValueError("{} requests missing PDF page {}".format(source["id"], page_number))
            text = _clean_page(reader.pages[page_number - 1].extract_text() or "", source["kind"] == "company_report")
            for chunk_index, chunk in enumerate(_chunks(text)):
                records.append({
                    "id": "{}:p{}:c{}".format(source["id"], page_number, chunk_index + 1),
                    "source_id": source["id"],
                    "company_slug": source.get("company_slug"),
                    "company_name": source.get("company_name"),
                    "title": source["title"],
                    "publisher": source["publisher"],
                    "url": source["url"],
                    "fiscal_year": source.get("fiscal_year"),
                    "page": page_number,
                    "text": chunk,
                    "sha256": digest,
                })
    return records
