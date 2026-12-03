
import os
import secrets
import shutil
from pathlib import Path

from dotenv import load_dotenv
from fastapi import APIRouter, Depends, HTTPException, Request, Response
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError

from database.db import get_db
from database.models import User

from auth.security import (
    hash_password,
    verify_password,
    create_access_token
)

from auth.dependencies import get_current_user


# Load environment variables
load_dotenv()

# Create authentication router
router = APIRouter(
    prefix="/api/auth",
    tags=["Authentication"]
)

# Cookie configuration
COOKIE_SECURE = os.getenv("COOKIE_SECURE", "false").lower() == "true"
COOKIE_SAMESITE = os.getenv("COOKIE_SAMESITE", "lax").lower()


# ==========================================
# REQUEST SCHEMAS
# ==========================================

class SignupRequest(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


# Added for account deletion
class DeleteAccountRequest(BaseModel):
    password: str = Field(min_length=1, max_length=128)


# ==========================================
# HELPER: SET AUTHENTICATION COOKIE
# ==========================================

def set_auth_cookie(response: Response, token: str):

    response.set_cookie(
        key="access_token",
        value=token,
        httponly=True,
        secure=COOKIE_SECURE,
        samesite=COOKIE_SAMESITE,
        max_age=60 * 60 * 24 * 365 * 10,
        path="/"
    )


# ==========================================
# 1. USER SIGNUP
# ==========================================

@router.post("/signup", status_code=201)
def signup(
    request_data: SignupRequest,
    db: Session = Depends(get_db)
):

    # Normalize email
    email = request_data.email.strip().lower()

    # Check whether email already exists
    existing_user = db.query(User).filter(
        User.email == email
    ).first()

    if existing_user:
        raise HTTPException(
            status_code=409,
            detail="Email is already registered."
        )

    # Hash password before saving
    hashed_password = hash_password(request_data.password)

    # Create new user
    new_user = User(
        name=request_data.name.strip(),
        email=email,
        password_hash=hashed_password
    )

    try:
        db.add(new_user)
        db.commit()
        db.refresh(new_user)

    except IntegrityError:
        db.rollback()

        raise HTTPException(
            status_code=409,
            detail="Email is already registered."
        )

    # Never return password or password hash
    return {
        "message": "Account created successfully.",
        "user": {
            "id": new_user.id,
            "name": new_user.name,
            "email": new_user.email
        }
    }


# ==========================================
# 2. USER LOGIN
# ==========================================

@router.post("/login")
def login(
    request_data: LoginRequest,
    response: Response,
    db: Session = Depends(get_db)
):

    # Normalize email
    email = request_data.email.strip().lower()

    # Find user
    user = db.query(User).filter(
        User.email == email
    ).first()

    # Check user and password
    if not user or not verify_password(
        request_data.password,
        user.password_hash
    ):
        raise HTTPException(
            status_code=401,
            detail="Invalid email or password."
        )

    # Generate JWT
    access_token = create_access_token(user.id)

    # Store JWT in HTTP-only cookie
    set_auth_cookie(response, access_token)

    # Return safe user information
    return {
        "message": "Login successful.",
        "user": {
            "id": user.id,
            "name": user.name,
            "email": user.email
        }
    }


# ==========================================
# 3. USER LOGOUT
# ==========================================

@router.post("/logout")
def logout(response: Response):

    # Remove authentication cookie
    response.delete_cookie(
        key="access_token",
        path="/",
        secure=COOKIE_SECURE,
        httponly=True,
        samesite=COOKIE_SAMESITE
    )

    return {
        "message": "Logged out successfully."
    }


# ==========================================
# 4. CURRENT USER PROFILE
# ==========================================

@router.get("/me")
def get_my_profile(
    current_user: User = Depends(get_current_user)
):

    # Return only public user information
    return {
        "id": current_user.id,
        "name": current_user.name,
        "email": current_user.email
    }


# ==========================================
# 5. DELETE USER ACCOUNT
# ==========================================

@router.delete("/delete-account")
def delete_account(
    request_data: DeleteAccountRequest,
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    # Verify password before deleting account
    if not verify_password(
        request_data.password,
        current_user.password_hash
    ):
        raise HTTPException(
            status_code=401,
            detail="Incorrect password."
        )

    # Generate user-specific namespace
    namespace = f"user-{current_user.id}"

    try:
        # Delete user's vectors from Pinecone
        rag_pipeline = request.app.state.rag_pipeline

        rag_pipeline.store.index.delete(
            delete_all=True,
            namespace=namespace
        )

        # Delete user's uploaded PDF files
        base_dir = Path(__file__).resolve().parent.parent
        user_upload_dir = base_dir / "data" / str(current_user.id)

        if user_upload_dir.exists():
            shutil.rmtree(user_upload_dir)

        # Delete user and related database records
        # Requires cascade relationships in database/models.py
        db.delete(current_user)
        db.commit()

    except Exception:
        db.rollback()

        raise HTTPException(
            status_code=500,
            detail="Account deletion failed. Please try again."
        )

    # Remove authentication cookie
    response.delete_cookie(
        key="access_token",
        path="/",
        secure=COOKIE_SECURE,
        httponly=True,
        samesite=COOKIE_SAMESITE
    )

    return {
        "message": "Account deleted successfully."
    }
