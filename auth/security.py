
import os
import jwt

from datetime import datetime, timedelta, timezone
from dotenv import load_dotenv
from pwdlib import PasswordHash

# Load environment variables
load_dotenv()

# Initialize password hashing with Argon2
password_hash = PasswordHash.recommended()

# Read JWT configuration from .env
SECRET_KEY = os.getenv("JWT_SECRET_KEY")
ALGORITHM = os.getenv("JWT_ALGORITHM", "HS256")

ACCESS_TOKEN_EXPIRE_MINUTES = int(
    os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "5256000")
)

# Check whether JWT secret exists
if not SECRET_KEY:
    raise ValueError("JWT_SECRET_KEY is missing from .env")


# ==========================================
# 1. PASSWORD HASHING
# ==========================================

def hash_password(password: str) -> str:
    """
    Convert a plain password into a secure Argon2 hash.
    """

    return password_hash.hash(password)


# ==========================================
# 2. PASSWORD VERIFICATION
# ==========================================

def verify_password(
    plain_password: str,
    hashed_password: str
) -> bool:
    """
    Compare entered password with the stored hash.
    """

    return password_hash.verify(
        plain_password,
        hashed_password
    )


# ==========================================
# 3. JWT TOKEN CREATION
# ==========================================

def create_access_token(user_id: str) -> str:
    """
    Generate a JWT token for an authenticated user.
    """

    # Calculate token expiration time
    expire = datetime.now(timezone.utc) + timedelta(
        minutes=ACCESS_TOKEN_EXPIRE_MINUTES
    )

    # JWT payload
    payload = {
        "sub": user_id,
        "exp": expire
    }

    # Generate JWT token
    token = jwt.encode(
        payload,
        SECRET_KEY,
        algorithm=ALGORITHM
    )

    return token


# ==========================================
# 4. JWT TOKEN VERIFICATION
# ==========================================

def verify_access_token(token: str):
    """
    Decode and verify a JWT token.
    Returns the user ID if valid, otherwise None.
    """

    try:
        payload = jwt.decode(
            token,
            SECRET_KEY,
            algorithms=[ALGORITHM]
        )

        user_id = payload.get("sub")

        if not user_id:
            return None

        return user_id

    except jwt.InvalidTokenError:
        return None
    
