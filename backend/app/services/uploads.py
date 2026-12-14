"""Validated local file storage. Files are checked by content (magic bytes), not by
the client-supplied name or MIME type, renamed to random names, and size-capped.
Swap save_file for a Cloudinary/S3 implementation in production if preferred."""
import secrets
from pathlib import Path

from fastapi import HTTPException, UploadFile

from app.core.config import get_settings

IMAGE_SIGS = {
    b"\xff\xd8\xff": ".jpg",
    b"\x89PNG\r\n\x1a\n": ".png",
    b"RIFF": ".webp",  # confirmed below with WEBP marker
}


def _sniff_image(head: bytes) -> str | None:
    if head.startswith(b"\xff\xd8\xff"):
        return ".jpg"
    if head.startswith(b"\x89PNG\r\n\x1a\n"):
        return ".png"
    if head[:4] == b"RIFF" and head[8:12] == b"WEBP":
        return ".webp"
    return None


async def _read_capped(file: UploadFile, max_mb: int) -> bytes:
    limit = max_mb * 1024 * 1024
    data = await file.read(limit + 1)
    if len(data) > limit:
        raise HTTPException(413, f"File is larger than {max_mb} MB.")
    if not data:
        raise HTTPException(400, "The file is empty.")
    return data


def _store(data: bytes, folder: str, ext: str) -> str:
    root: Path = get_settings().media_dir / folder
    root.mkdir(parents=True, exist_ok=True)
    name = secrets.token_hex(16) + ext
    (root / name).write_bytes(data)
    return f"/media/{folder}/{name}"


async def save_image(file: UploadFile) -> str:
    data = await _read_capped(file, get_settings().max_image_mb)
    ext = _sniff_image(data[:16])
    if not ext:
        raise HTTPException(415, "Upload a JPEG, PNG or WebP image.")
    return _store(data, "products", ext)


async def save_pdf(file: UploadFile) -> str:
    data = await _read_capped(file, get_settings().max_datasheet_mb)
    if not data.startswith(b"%PDF-"):
        raise HTTPException(415, "Upload a PDF datasheet.")
    return _store(data, "datasheets", ".pdf")


def delete_media(url: str | None) -> None:
    if not url or not url.startswith("/media/"):
        return
    root = get_settings().media_dir.resolve()
    path = (root / url.removeprefix("/media/")).resolve()
    if root in path.parents and path.is_file():  # no path traversal
        path.unlink()
