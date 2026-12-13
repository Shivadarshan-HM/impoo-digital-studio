import logging
import cloudinary.uploader
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, status

from app.core.security import get_current_admin
from app.models.admin import Admin

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/admin/upload", tags=["Admin Upload"])

ALLOWED_IMAGE_CONTENT_TYPES = {"image/jpeg", "image/png", "image/webp"}
MAX_UPLOAD_BYTES = 10 * 1024 * 1024  # 10 MB


def _is_valid_image_magic(data: bytes) -> bool:
    """Verify JPEG, PNG, or WebP magic bytes to prevent spoofed Content-Type uploads."""
    if len(data) < 12:
        return False
    # JPEG: FF D8 FF
    if data[:3] == b"\xff\xd8\xff":
        return True
    # PNG: 89 50 4E 47 0D 0A 1A 0A
    if data[:8] == b"\x89PNG\r\n\x1a\n":
        return True
    # WebP: RIFF....WEBP
    if data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return True
    return False


@router.post(
    "",
    status_code=status.HTTP_201_CREATED,
    summary="Upload Image File to Cloudinary",
)
async def upload_image(
    file: UploadFile = File(...),
    current_admin: Admin = Depends(get_current_admin),
):
    """
    Accepts multipart file upload (JPEG, PNG, WebP up to 10MB), validates MIME & magic bytes,
    uploads directly to Cloudinary under 'impo-digital-studio', and returns secure_url & public_id.
    """
    content_type = (file.content_type or "").lower().split(";")[0].strip()
    if content_type not in ALLOWED_IMAGE_CONTENT_TYPES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="File must be a JPEG, PNG, or WebP image.",
        )

    # Read bounded bytes (+1 byte to detect oversized payloads without OOM)
    contents = await file.read(MAX_UPLOAD_BYTES + 1)
    if len(contents) == 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded file is empty.",
        )
    if len(contents) > MAX_UPLOAD_BYTES:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail="Image size exceeds the 10MB upload limit.",
        )

    if not _is_valid_image_magic(contents):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or corrupted image file contents.",
        )

    try:
        upload_result = cloudinary.uploader.upload(
            contents,
            folder="impo-digital-studio",
            resource_type="image",
        )

        secure_url = upload_result.get("secure_url")
        public_id = upload_result.get("public_id")

        if not secure_url:
            raise RuntimeError("Cloudinary did not return a secure URL.")

        logger.info(f"✅ Image uploaded to Cloudinary: {public_id} -> {secure_url}")
        return {
            "secure_url": secure_url,
            "public_id": public_id,
        }

    except Exception as e:
        logger.error(f"❌ Cloudinary upload failed: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to upload image to Cloudinary.",
        )
