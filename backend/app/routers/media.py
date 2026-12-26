import mimetypes
import re
from typing import Optional

from bson import ObjectId
from bson.errors import InvalidId
from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile, status
from fastapi.responses import StreamingResponse
from motor.motor_asyncio import AsyncIOMotorGridFSBucket

from app.core.database import get_database
from app.core.security import now_iso, require_permission

router = APIRouter(prefix="/api/media", tags=["Media Vault (GridFS)"])

BUCKET_NAME = "praviz_media"
MAX_UPLOAD_BYTES = 15 * 1024 * 1024  # 15 MB safety limit
ALLOWED_EXTENSIONS = {".pdf", ".png", ".jpg", ".jpeg", ".webp", ".gif", ".mp4", ".webm"}
ALLOWED_CATEGORIES = {"brochure", "image", "video", "general"}
CHUNK_SIZE = 256 * 1024


def _safe_filename(name: str) -> str:
    base = (name or "upload.bin").split("/")[-1].split("\\")[-1]
    cleaned = re.sub(r"[^a-zA-Z0-9._-]", "_", base).strip("._")
    return cleaned[:120] or "file.bin"


def _ext_of(filename: str) -> str:
    idx = filename.rfind(".")
    return filename[idx:].lower() if idx != -1 else ""


def _parse_oid(file_id: str) -> ObjectId:
    try:
        return ObjectId(file_id)
    except (InvalidId, TypeError) as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid media file ID.",
        ) from exc


def _serialize_file_doc(doc: dict) -> dict:
    meta = doc.get("metadata") or {}
    fid = str(doc["_id"])
    return {
        "id": fid,
        "filename": doc.get("filename", "file"),
        "title": meta.get("title") or doc.get("filename", "file"),
        "category": meta.get("category", "general"),
        "content_type": meta.get("content_type", "application/octet-stream"),
        "size_bytes": int(doc.get("length", 0)),
        "uploaded_by": meta.get("uploaded_by", ""),
        "uploaded_at": meta.get("uploaded_at", ""),
        "url": f"/api/media/{fid}",
    }


@router.get("")
async def list_media(category: Optional[str] = Query(default=None)):
    db = get_database()
    filt: dict = {}
    if category and category != "all":
        filt["metadata.category"] = category
    docs = (
        await db[f"{BUCKET_NAME}.files"]
        .find(filt)
        .sort("uploadDate", -1)
        .to_list(length=200)
    )
    return {"ok": True, "files": [_serialize_file_doc(d) for d in docs]}


@router.post("/upload", status_code=status.HTTP_201_CREATED)
async def upload_media(
    file: UploadFile = File(...),
    title: str = Form(default=""),
    category: str = Form(default="general"),
    admin: dict = Depends(require_permission("media:manage")),
):
    safe_name = _safe_filename(file.filename or "file")
    ext = _ext_of(safe_name)
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported file type '{ext}'. Allowed: {', '.join(sorted(ALLOWED_EXTENSIONS))}",
        )

    norm_cat = category.strip().lower()
    if norm_cat not in ALLOWED_CATEGORIES:
        norm_cat = "brochure" if ext == ".pdf" else "image" if ext in {".png", ".jpg", ".jpeg", ".webp", ".gif"} else "video" if ext in {".mp4", ".webm"} else "general"

    data = await file.read()
    if not data:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")
    if len(data) > MAX_UPLOAD_BYTES:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail="File exceeds 15 MB limit.",
        )

    guessed_type = mimetypes.guess_type(safe_name)[0]
    content_type = file.content_type or guessed_type or "application/octet-stream"
    ts = now_iso()

    db = get_database()
    bucket = AsyncIOMotorGridFSBucket(db, bucket_name=BUCKET_NAME)
    metadata = {
        "title": title.strip()[:120] or safe_name,
        "category": norm_cat,
        "content_type": content_type,
        "uploaded_by": admin["email"],
        "uploaded_at": ts,
    }
    file_oid = await bucket.upload_from_stream(safe_name, data, metadata=metadata)
    await db.audit_log.insert_one(
        {
            "action": "MEDIA_UPLOAD",
            "actor": admin["email"],
            "detail": f"Uploaded {safe_name} ({norm_cat}, {len(data)} bytes) -> {file_oid}",
            "created_at": ts,
        }
    )

    fid = str(file_oid)
    return {
        "ok": True,
        "file": {
            "id": fid,
            "filename": safe_name,
            "title": metadata["title"],
            "category": norm_cat,
            "content_type": content_type,
            "size_bytes": len(data),
            "uploaded_by": admin["email"],
            "uploaded_at": ts,
            "url": f"/api/media/{fid}",
        },
    }


@router.get("/{file_id}")
async def stream_media(file_id: str, download: bool = Query(default=False)):
    oid = _parse_oid(file_id)
    db = get_database()
    doc = await db[f"{BUCKET_NAME}.files"].find_one({"_id": oid})
    if not doc:
        raise HTTPException(status_code=404, detail="Media file not found.")

    meta = doc.get("metadata") or {}
    content_type = meta.get("content_type", "application/octet-stream")
    safe_name = _safe_filename(doc.get("filename", "file"))
    disposition = "attachment" if download else "inline"

    bucket = AsyncIOMotorGridFSBucket(db, bucket_name=BUCKET_NAME)
    grid_out = await bucket.open_download_stream(oid)

    async def iterator():
        while True:
            chunk = await grid_out.readchunk()
            if not chunk:
                break
            yield chunk

    headers = {
        "Content-Disposition": f'{disposition}; filename="{safe_name}"',
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "public, max-age=3600",
    }
    return StreamingResponse(iterator(), media_type=content_type, headers=headers)


@router.delete("/{file_id}")
async def delete_media(file_id: str, admin: dict = Depends(require_permission("media:manage"))):
    oid = _parse_oid(file_id)
    db = get_database()
    doc = await db[f"{BUCKET_NAME}.files"].find_one({"_id": oid})
    if not doc:
        raise HTTPException(status_code=404, detail="Media file not found.")

    bucket = AsyncIOMotorGridFSBucket(db, bucket_name=BUCKET_NAME)
    await bucket.delete(oid)
    await db.audit_log.insert_one(
        {
            "action": "MEDIA_DELETE",
            "actor": admin["email"],
            "detail": f"Deleted media {doc.get('filename', file_id)} ({file_id})",
            "created_at": now_iso(),
        }
    )
    return {"ok": True, "deleted": file_id}
