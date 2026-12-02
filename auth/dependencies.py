
from fastapi import Depends, HTTPException, Request, status
from sqlalchemy.orm import Session

# Database connection and models
from database.db import get_db
from database.models import User

# JWT verification function
from auth.security import verify_access_token


# ==========================================
# GET CURRENT LOGGED-IN USER
# ==========================================

def get_current_user(
    request: Request,
    db: Session = Depends(get_db)
):
    """
    Identify the currently authenticated user.

    1. Read JWT from HTTP-only cookie.
    2. Verify JWT token.
    3. Extract user ID.
    4. Find user in PostgreSQL.
    5. Return the authenticated user.
    """

    # Read JWT token from browser cookie
    token = request.cookies.get("access_token")

    # Check whether token exists
    if not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Please log in to access this resource."
        )

    # Verify JWT and extract user ID
    user_id = verify_access_token(token)

    # Reject invalid or expired tokens
    if not user_id:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired authentication token."
        )

    # Find authenticated user in PostgreSQL
    user = db.query(User).filter(
        User.id == user_id
    ).first()

    # Check whether user exists
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User account not found."
        )

    # Return authenticated user
    return user
