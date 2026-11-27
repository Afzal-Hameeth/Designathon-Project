"""Content-addressed storage for uploaded circular files."""

import hashlib
from pathlib import Path

from config import settings


def compute_source_hash(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def save_source_file(data: bytes, source_hash: str, file_name: str) -> Path:
    settings.uploads_dir.mkdir(parents=True, exist_ok=True)
    path = settings.uploads_dir / f"{source_hash}{Path(file_name).suffix.lower() or '.pdf'}"
    if not path.exists():
        path.write_bytes(data)
    return path
