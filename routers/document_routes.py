
from pathlib import Path

from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from database.db import get_db
from database.models import Document, User
from auth.dependencies import get_current_user


router = APIRouter(
    prefix="/api/documents",
    tags=["Documents"]
)

# Assumes document_routes.py is inside the project's routes/ folder
UPLOAD_DIR = Path(__file__).resolve().parent.parent / "data"


# ==========================================
# 1. GET USER DOCUMENTS
# ==========================================

@router.get("/")
def get_documents(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    documents = db.query(Document).filter(
        Document.user_id == current_user.id
    ).order_by(Document.created_at.desc()).all()

    return {
        "documents": [
            {
                "id": doc.id,
                "filename": doc.filename,
                "status": doc.status,
                "created_at": (
                    doc.created_at.isoformat()
                    if doc.created_at else None
                )
            }
            for doc in documents
        ],
        "total_documents": len(documents)
    }


# ==========================================
# 2. PREVIEW USER DOCUMENT
# ==========================================

@router.get("/{document_id}/preview")
def preview_document(
    document_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    # Find document belonging to the logged-in user
    document = db.query(Document).filter(
        Document.id == document_id,
        Document.user_id == current_user.id
    ).first()

    if not document:
        raise HTTPException(
            status_code=404,
            detail="Document not found."
        )

    # Only preview completed documents
    if document.status != "completed":
        raise HTTPException(
            status_code=409,
            detail="Document is not ready for preview."
        )

    # Resolve the saved file path safely
    file_path = (UPLOAD_DIR / document.storage_key).resolve()
    upload_root = UPLOAD_DIR.resolve()

    if not file_path.is_relative_to(upload_root):
        raise HTTPException(
            status_code=400,
            detail="Invalid document storage path."
        )

    if not file_path.exists() or not file_path.is_file():
        raise HTTPException(
            status_code=404,
            detail="Uploaded PDF file not found."
        )

    # Return PDF for inline browser preview
    return FileResponse(
        path=file_path,
        media_type="application/pdf",
        filename=document.filename,
        content_disposition_type="inline"
    )


# ==========================================
# 3. DELETE USER DOCUMENT
# ==========================================

@router.delete("/{document_id}")
def delete_document(
    document_id: str,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    # Find document belonging to the logged-in user
    document = db.query(Document).filter(
        Document.id == document_id,
        Document.user_id == current_user.id
    ).first()

    if not document:
        raise HTTPException(
            status_code=404,
            detail="Document not found."
        )

    # Do not delete a document while it is being ingested
    if document.status == "processing":
        raise HTTPException(
            status_code=409,
            detail="Document is still processing. Try again later."
        )

    try:
        # Resolve the saved file path safely
        file_path = (UPLOAD_DIR / document.storage_key).resolve()
        upload_root = UPLOAD_DIR.resolve()

        if not file_path.is_relative_to(upload_root):
            raise HTTPException(
                status_code=400,
                detail="Invalid document storage path."
            )

        # Delete document-specific Pinecone vectors
        namespace = f"user-{current_user.id}"

        rag_pipeline = request.app.state.rag_pipeline

        rag_pipeline.store.delete_document(
            document_id=document.id,
            namespace=namespace
        )

        # Delete uploaded PDF from local storage
        if file_path.exists():
            file_path.unlink()

        # Delete document record from database
        db.delete(document)
        db.commit()

        return {
            "message": "Document deleted successfully.",
            "document_id": document_id
        }

    except HTTPException:
        db.rollback()
        raise

    except Exception as e:
        db.rollback()

        print("DOCUMENT DELETE ERROR:", repr(e))

        raise HTTPException(
            status_code=500,
            detail="Document deletion failed. Please try again."
        ) from e
