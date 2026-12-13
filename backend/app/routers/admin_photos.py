from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_admin
from app.core.cloudinary_config import delete_cloudinary_image
from app.models.admin import Admin
from app.models.category import Category
from app.models.photo import Photo

from app.schemas.photo import (
    PhotoCreate,
    PhotoUpdate,
    PhotoReorderRequest,
    PhotoResponse,
)

router = APIRouter(prefix="/admin/photos", tags=["Admin Photos"])


@router.get(
    "",
    response_model=List[PhotoResponse],
    summary="List Category Photos",
)
def list_photos(
    category_id: Optional[int] = Query(None, description="Filter photos by Category ID"),
    db: Session = Depends(get_db),
    current_admin: Admin = Depends(get_current_admin),
):
    query = db.query(Photo)
    if category_id is not None:
        query = query.filter(Photo.category_id == category_id)
    
    photos = query.order_by(Photo.display_order.asc(), Photo.created_at.desc()).all()
    return photos


@router.post(
    "",
    response_model=PhotoResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Create Photo Record",
)
def create_photo(
    payload: PhotoCreate,
    db: Session = Depends(get_db),
    current_admin: Admin = Depends(get_current_admin),
):
    category = db.query(Category).filter(Category.id == payload.category_id).first()
    if not category:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Category with id {payload.category_id} not found",
        )

    should_be_cover = payload.is_cover or not category.cover_image_url

    # If this is marked as cover photo, unset any existing cover photos for this category
    if should_be_cover:
        db.query(Photo).filter(
            Photo.category_id == payload.category_id, Photo.is_cover.is_(True)
        ).update({"is_cover": False})

    photo = Photo(
        category_id=payload.category_id,
        image_url=payload.image_url,
        display_order=payload.display_order,
        is_cover=should_be_cover,
        is_published=payload.is_published,
    )
    db.add(photo)
    if should_be_cover:
        category.cover_image_url = payload.image_url
    db.commit()
    db.refresh(photo)

    return photo


@router.delete(
    "/{photo_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete Photo (Auto-promotes new cover if needed)",
)
def delete_photo(
    photo_id: int,
    db: Session = Depends(get_db),
    current_admin: Admin = Depends(get_current_admin),
):
    photo = db.query(Photo).filter(Photo.id == photo_id).first()
    if not photo:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Photo with id {photo_id} not found",
        )

    category_id = photo.category_id
    was_cover = photo.is_cover

    image_url_to_delete = photo.image_url

    db.delete(photo)
    db.commit()

    if image_url_to_delete:
        delete_cloudinary_image(image_url_to_delete)

    # If deleted photo was cover, auto-promote another remaining photo (preferring published)
    if was_cover:
        next_cover = (
            db.query(Photo)
            .filter(Photo.category_id == category_id, Photo.is_published.is_(True))
            .order_by(Photo.display_order.asc(), Photo.created_at.desc())
            .first()
        ) or (
            db.query(Photo)
            .filter(Photo.category_id == category_id)
            .order_by(Photo.display_order.asc(), Photo.created_at.desc())
            .first()
        )

        category = db.query(Category).filter(Category.id == category_id).first()
        if next_cover:
            next_cover.is_cover = True
            if category:
                category.cover_image_url = next_cover.image_url
        else:
            if category:
                category.cover_image_url = None
        db.commit()

    return None


@router.patch(
    "/{photo_id}/set-cover",
    response_model=PhotoResponse,
    summary="Set Photo as Category Cover Image",
)
def set_cover_photo(
    photo_id: int,
    db: Session = Depends(get_db),
    current_admin: Admin = Depends(get_current_admin),
):
    photo = db.query(Photo).filter(Photo.id == photo_id).first()
    if not photo:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Photo with id {photo_id} not found",
        )

    category_id = photo.category_id

    # Reset all photos in category to is_cover=False
    db.query(Photo).filter(Photo.category_id == category_id).update({"is_cover": False})

    # Set this photo as cover
    photo.is_cover = True

    # Update parent category cover_image_url
    category = db.query(Category).filter(Category.id == category_id).first()
    if category:
        category.cover_image_url = photo.image_url

    db.commit()
    db.refresh(photo)
    return photo


@router.patch(
    "/reorder",
    status_code=status.HTTP_200_OK,
    summary="Bulk Reorder Photos",
)
def reorder_photos(
    payload: PhotoReorderRequest,
    db: Session = Depends(get_db),
    current_admin: Admin = Depends(get_current_admin),
):
    for item in payload.items:
        db.query(Photo).filter(Photo.id == item.id).update(
            {"display_order": item.display_order}
        )
    db.commit()
    return {"message": "Photo order updated successfully"}


@router.patch(
    "/{photo_id}",
    response_model=PhotoResponse,
    summary="Update Photo Metadata (e.g. Publish Status)",
)
def update_photo(
    photo_id: int,
    payload: PhotoUpdate,
    db: Session = Depends(get_db),
    current_admin: Admin = Depends(get_current_admin),
):
    photo = db.query(Photo).filter(Photo.id == photo_id).first()
    if not photo:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Photo with id {photo_id} not found",
        )

    update_data = payload.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        if value is not None:
            setattr(photo, field, value)

    db.commit()
    db.refresh(photo)
    return photo
