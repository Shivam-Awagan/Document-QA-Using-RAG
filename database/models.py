
import uuid

from sqlalchemy import (
    Column,
    String,
    Text,
    DateTime,
    ForeignKey,
    UniqueConstraint
)

from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from database.db import Base


# Generate unique IDs for database records
def generate_uuid():
    return str(uuid.uuid4())


# ==========================================
# 1. USERS TABLE
# ==========================================

class User(Base):

    __tablename__ = "users"

    # Primary key
    id = Column(String(36), primary_key=True, default=generate_uuid)

    # User details
    name = Column(String(100), nullable=False)
    email = Column(String(255), unique=True, index=True, nullable=False)

    # Store hashed password, never plain password
    password_hash = Column(String(255), nullable=False)

    # Account creation time
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # Relationships
    chats = relationship(
        "Chat",
        back_populates="user",
        cascade="all, delete-orphan"
    )

    documents = relationship(
        "Document",
        back_populates="user",
        cascade="all, delete-orphan"
    )


# ==========================================
# 2. CHATS TABLE
# ==========================================

class Chat(Base):

    __tablename__ = "chats"

    id = Column(String(36), primary_key=True, default=generate_uuid)

    # Connect chat to its owner
    user_id = Column(
        String(36),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )

    title = Column(String(255), nullable=False, default="New Chat")

    created_at = Column(DateTime(timezone=True), server_default=func.now())

    updated_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now()
    )

    # Relationships
    user = relationship("User", back_populates="chats")

    messages = relationship(
        "Message",
        back_populates="chat",
        cascade="all, delete-orphan"
    )


# ==========================================
# 3. MESSAGES TABLE
# ==========================================

class Message(Base):

    __tablename__ = "messages"

    id = Column(String(36), primary_key=True, default=generate_uuid)

    chat_id = Column(
        String(36),
        ForeignKey("chats.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )

    # Store owner ID for access control and querying
    user_id = Column(
        String(36),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )

    # user or assistant
    role = Column(String(20), nullable=False)

    content = Column(Text, nullable=False)

    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # Relationship
    chat = relationship("Chat", back_populates="messages")


# ==========================================
# 4. DOCUMENTS TABLE
# ==========================================

class Document(Base):

    __tablename__ = "documents"

    id = Column(String(36), primary_key=True, default=generate_uuid)

    # Document owner
    user_id = Column(
        String(36),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )

    filename = Column(String(255), nullable=False)

    # File location or object-storage key
    storage_key = Column(String(500), nullable=False)

    # pending, processing, completed, failed
    status = Column(String(30), nullable=False, default="pending")

    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # Relationship
    user = relationship("User", back_populates="documents")

    # Prevent duplicate storage keys for one user
    __table_args__ = (
        UniqueConstraint("user_id", "storage_key", name="uq_user_document_storage"),
    )
