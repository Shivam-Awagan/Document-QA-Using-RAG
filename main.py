
"""
main.py
--------
FastAPI application exposing the RAG pipeline as a web service.

Run locally:
    uvicorn main:app --host 0.0.0.0 --port 8000 --reload

Run in Docker:
    uvicorn main:app --host 0.0.0.0 --port 8000
"""

import os
import uuid
import shutil
from pathlib import Path

from fastapi import (
    FastAPI,
    UploadFile,
    File,
    HTTPException,
    Request,
    Depends
)
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import HTMLResponse
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates
from sqlalchemy.orm import Session

from pipeline import RAGPipeline

# Database
from database.db import get_db
from database.models import User, Document

# Authentication
from auth.auth_routes import router as auth_router
from auth.dependencies import get_current_user

# Chat management
from routers.chat_routes import router as chat_router
from routers.document_routes import router as document_router


app = FastAPI(title="RAG Pipeline with Pinecone")


# ==========================================
# CORS CONFIGURATION
# ==========================================

# Configure trusted frontend origins through environment variables.
# Example:
# FRONTEND_ORIGINS=http://localhost:5173,http://127.0.0.1:5173

frontend_origins = os.getenv(
    "FRONTEND_ORIGINS",
    "http://localhost:5173,http://127.0.0.1:5173"
).split(",")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[origin.strip() for origin in frontend_origins],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)


# ==========================================
# REGISTER ROUTERS
# ==========================================

app.include_router(auth_router)
app.include_router(chat_router)
app.include_router(document_router)

# ==========================================
# DIRECTORIES AND TEMPLATES
# ==========================================

BASE_DIR = Path(__file__).resolve().parent

UPLOAD_DIR = BASE_DIR / "data"
UPLOAD_DIR.mkdir(exist_ok=True)

app.mount(
    "/static",
    StaticFiles(directory=str(BASE_DIR / "static")),
    name="static"
)

templates = Jinja2Templates(
    directory=str(BASE_DIR / "templates")
)


# ==========================================
# RAG PIPELINE INITIALIZATION
# ==========================================

@app.on_event("startup")
def load_pipeline():
    """
    Initialize one shared RAG pipeline.

    Both main.py and chat_routes.py use this instance.
    This avoids reloading the embedding model twice.
    """

    app.state.rag_pipeline = RAGPipeline()


# ==========================================
# HOME PAGE
# ==========================================

@app.get("/", response_class=HTMLResponse)
def home(request: Request):
    return templates.TemplateResponse(
        request,
        "index.html"
    )


# ==========================================
# HEALTH CHECK
# ==========================================

@app.get("/api/health")
def health():
    return {
        "status": "ok"
    }


# ==========================================
# PDF INGESTION
# ==========================================

@app.post("/api/ingest")
async def ingest(
    request: Request,
    files: list[UploadFile] = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Upload PDFs and ingest them into the authenticated
    user's Pinecone namespace.
    """

    if not files:
        raise HTTPException(
            status_code=400,
            detail="No files uploaded"
        )

    # Generate namespace using authenticated user ID
    namespace = f"user-{current_user.id}"

    # Create a separate upload directory for each user
    user_upload_dir = UPLOAD_DIR / current_user.id
    user_upload_dir.mkdir(parents=True, exist_ok=True)

    rag_pipeline = request.app.state.rag_pipeline

    saved_files = []
    total_chunks = 0

    for upload in files:

        original_filename = Path(
            upload.filename or ""
        ).name

        if not original_filename.lower().endswith(".pdf"):
            raise HTTPException(
                status_code=400,
                detail="Only PDF files are supported."
            )

        # Generate a unique stored filename
        stored_filename = f"{uuid.uuid4().hex}.pdf"

        dest = user_upload_dir / stored_filename

        try:
            # Save uploaded PDF
            with dest.open("wb") as file:
                shutil.copyfileobj(upload.file, file)

            # Save document metadata in PostgreSQL
            document = Document(
                user_id=current_user.id,
                filename=original_filename,
                storage_key=str(
                    Path(current_user.id) / stored_filename
                ),
                status="processing"
            )

            db.add(document)
            db.commit()
            db.refresh(document)

            try:
                # Ingest into the user's Pinecone namespace
                chunks = rag_pipeline.ingest(
                    str(dest),
                    namespace=namespace,
                    original_filename=original_filename,
                    document_id=document.id
                )

                document.status = "completed"
                db.commit()

                total_chunks += chunks

                saved_files.append({
                    "document_id": document.id,
                    "filename": document.filename,
                    "chunks_indexed": chunks
                })

            except Exception as e:
                # Print actual ingestion error
                print("PDF INGESTION ERROR:", repr(e))
                
                # Mark document as failed
                document.status = "failed"
                db.commit()

                raise HTTPException(
                    status_code=500,
                    detail=f"Failed to ingest {original_filename}."
                ) from e

        except HTTPException:
            raise

        except Exception as e:
            db.rollback()

            raise HTTPException(
                status_code=500,
                detail=f"Failed to upload {original_filename}."
            ) from e

        finally:
            await upload.close()

    return {
        "message": "PDF ingestion completed successfully.",
        "files": saved_files,
        "total_files": len(saved_files),
        "chunks_indexed": total_chunks
    }


# ==========================================
# ASK QUESTION
# ==========================================

@app.post("/api/ask")
def ask(
    payload: dict,
    request: Request,
    current_user: User = Depends(get_current_user)
):
    """
    Authenticated RAG question endpoint.
    Retrieves documents only from the user's namespace.
    """

    question = payload.get("question", "")
    top_k = payload.get("top_k")

    if not isinstance(question, str) or not question.strip():
        raise HTTPException(
            status_code=400,
            detail="Question cannot be empty"
        )

    namespace = f"user-{current_user.id}"

    rag_pipeline = request.app.state.rag_pipeline

    result = rag_pipeline.ask(
        question,
        top_k=top_k,
        namespace=namespace
    )

    return result
