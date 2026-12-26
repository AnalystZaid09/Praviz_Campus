import uuid

from fastapi import APIRouter, Depends, HTTPException, Query, status

from app.core.database import get_database
from app.core.security import get_current_user, now_iso
from app.models.schemas import CertificateIssueRequest

router = APIRouter(prefix="/api/certificates", tags=["Certificates"])


@router.get("")
async def list_or_verify_certificates(
    cert_id: str = Query(default=""),
):
    db = get_database()
    if cert_id.strip():
        cert = await db.certificates.find_one({"cert_id": cert_id.strip().upper()}, {"_id": 0})
        if not cert:
            return {"ok": False, "certificate": None, "message": "Certificate ID not found."}
        return {"ok": True, "certificate": cert}

    certs = await db.certificates.find({}, {"_id": 0}).sort("issued_at", -1).limit(50).to_list(length=50)
    return {"ok": True, "certificates": certs}


@router.get("/mine")
async def my_certificates(user: dict = Depends(get_current_user)):
    db = get_database()
    certs = await db.certificates.find(
        {"user_id": user["id"]}, {"_id": 0}
    ).sort("issued_at", -1).to_list(length=50)
    return {"ok": True, "certificates": certs}


@router.post("/issue", status_code=status.HTTP_201_CREATED)
async def issue_certificate(
    payload: CertificateIssueRequest,
    user: dict = Depends(get_current_user),
):
    db = get_database()
    cert_id = f"PVZ-CERT-2026-{uuid.uuid4().hex[:6].upper()}"
    ts = now_iso()
    doc = {
        "cert_id": cert_id,
        "user_id": user["id"],
        "student_name": user.get("name", "Student"),
        "college": (payload.college or user.get("college") or "").strip(),
        "track": payload.track.strip(),
        "xp": int(user.get("xp", 0)),
        "issued_by": "Praviz Technologies (Pranjal Joshi & Syed Zaid Ali)",
        "issued_at": ts,
    }
    await db.certificates.insert_one(doc)
    await db.audit_log.insert_one(
        {
            "action": "CERT_ISSUE",
            "actor": user["email"],
            "detail": f"Issued {cert_id} for {payload.track}",
            "created_at": ts,
        }
    )
    doc.pop("_id", None)
    return {"ok": True, "certificate": doc}
