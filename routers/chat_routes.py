
from fastapi import APIRouter, Depends, HTTPException, status, Request
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

# Database connection
from database.db import get_db

# Database models
from database.models import Chat, Message, User, Document

# Authentication dependency
from auth.dependencies import get_current_user


# Create Chat Router
router = APIRouter(
    prefix="/api/chats",
    tags=["Chat Management"]
)

# ==========================================
# REQUEST SCHEMAS
# ==========================================

class CreateChatRequest(BaseModel):
    title: str = Field(default="New Chat", min_length=1, max_length=255)


class RenameChatRequest(BaseModel):
    title: str = Field(min_length=1, max_length=255)


class CreateMessageRequest(BaseModel):
    content: str = Field(min_length=1)
    response_language: str = Field(default="English")

# ==========================================
# HELPER FUNCTION
# ==========================================

def get_user_chat(chat_id: str, user_id: str, db: Session):
    """
    Find a chat that belongs to the authenticated user.
    Prevents users from accessing other users' chats.
    """

    chat = db.query(Chat).filter(
        Chat.id == chat_id,
        Chat.user_id == user_id
    ).first()

    if not chat:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Chat not found."
        )

    return chat


# ==========================================
# HELPER FUNCTION - DOCUMENT DETECTION
# ==========================================

def is_latest_document_question(question: str) -> bool:
    """
    Check whether the user is referring to their latest uploaded document.
    """

    question = question.lower()

    keywords = [
        "recently uploaded",
        "latest uploaded",
        "last uploaded",
        "latest document",
        "recent document",
        "last document",
        "this document",
        "this pdf",
        "uploaded pdf",
        "uploaded document",
        "abhi upload",
        "latest pdf"
    ]

    return any(keyword in question for keyword in keywords)


# ==========================================
# 1. CREATE NEW CHAT
# ==========================================

@router.post("/", status_code=status.HTTP_201_CREATED)
def create_chat(
    request_data: CreateChatRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    new_chat = Chat(
        user_id=current_user.id,
        title=request_data.title.strip()
    )

    db.add(new_chat)
    db.commit()
    db.refresh(new_chat)

    return {
        "message": "Chat created successfully.",
        "chat": {
            "id": new_chat.id,
            "title": new_chat.title,
            "created_at": new_chat.created_at
        }
    }


# ==========================================
# 2. GET ALL USER CHATS
# ==========================================

@router.get("/")
def get_all_chats(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    chats = db.query(Chat).filter(
        Chat.user_id == current_user.id
    ).order_by(
        Chat.updated_at.desc()
    ).all()

    return {
        "total_chats": len(chats),
        "chats": [
            {
                "id": chat.id,
                "title": chat.title,
                "created_at": chat.created_at,
                "updated_at": chat.updated_at
            }
            for chat in chats
        ]
    }


# ==========================================
# 3. GET CHAT AND ITS MESSAGES
# ==========================================

@router.get("/{chat_id}")
def get_chat_messages(
    chat_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    chat = get_user_chat(
        chat_id,
        current_user.id,
        db
    )

    messages = db.query(Message).filter(
        Message.chat_id == chat.id,
        Message.user_id == current_user.id
    ).order_by(
        Message.created_at.asc()
    ).all()

    return {
        "chat": {
            "id": chat.id,
            "title": chat.title
        },
        "messages": [
            {
                "id": message.id,
                "role": message.role,
                "content": message.content,
                "created_at": message.created_at
            }
            for message in messages
        ]
    }


# ==========================================
# 4. RENAME CHAT
# ==========================================

@router.patch("/{chat_id}")
def rename_chat(
    chat_id: str,
    request_data: RenameChatRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    chat = get_user_chat(
        chat_id,
        current_user.id,
        db
    )

    chat.title = request_data.title.strip()

    db.commit()
    db.refresh(chat)

    return {
        "message": "Chat renamed successfully.",
        "chat": {
            "id": chat.id,
            "title": chat.title
        }
    }


# ==========================================
# 5. DELETE CHAT
# ==========================================

@router.delete("/{chat_id}")
def delete_chat(
    chat_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    chat = get_user_chat(
        chat_id,
        current_user.id,
        db
    )

    db.delete(chat)
    db.commit()

    return {
        "message": "Chat and its messages deleted successfully."
    }


# ==========================================
# 6. SAVE USER MESSAGE
# ==========================================

@router.post("/{chat_id}/messages", status_code=status.HTTP_201_CREATED)
def save_user_message(
    chat_id: str,
    request_data: CreateMessageRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    chat = get_user_chat(
        chat_id,
        current_user.id,
        db
    )

    new_message = Message(
        chat_id=chat.id,
        user_id=current_user.id,
        role="user",
        content=request_data.content.strip()
    )

    db.add(new_message)

    db.commit()
    db.refresh(new_message)
    db.refresh(chat)

    return {
        "message": "User message saved successfully.",
        "data": {
            "id": new_message.id,
            "chat_id": new_message.chat_id,
            "role": new_message.role,
            "content": new_message.content,
            "created_at": new_message.created_at
        }
    }


# ==========================================
# 7. ASK QUESTION USING RAG
# ==========================================

@router.post("/{chat_id}/ask")
def ask_question(
    chat_id: str,
    request_data: CreateMessageRequest,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Verify that the chat belongs to the logged-in user
    chat = get_user_chat(
        chat_id,
        current_user.id,
        db
    )

    question = request_data.content.strip()

    if not question:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Question cannot be empty."
        )

    # Generate namespace using authenticated user ID
    namespace = f"user-{current_user.id}"

    # Save user message
    user_message = Message(
        chat_id=chat.id,
        user_id=current_user.id,
        role="user",
        content=question
    )

    db.add(user_message)

    try:
        db.commit()
        db.refresh(user_message)

        # Identify whether the user is referring to the latest uploaded document
        source_filter = None

        if is_latest_document_question(question):

            latest_document = db.query(Document).filter(
                Document.user_id == current_user.id,
                Document.status == "completed"
            ).order_by(
                Document.created_at.desc()
            ).first()

            if not latest_document:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="No uploaded document found."
                )

            source_filter = latest_document.filename

        # Retrieve documents and generate answer
        result = request.app.state.rag_pipeline.ask(
            question=question,
            namespace=namespace,
            source_filter=source_filter,
            response_language=request_data.response_language
        )

        answer = result["answer"]
        sources = result["sources"]

        # Save assistant response
        assistant_message = Message(
            chat_id=chat.id,
            user_id=current_user.id,
            role="assistant",
            content=answer
        )

        db.add(assistant_message)

        db.commit()
        db.refresh(assistant_message)

        return {
            "message": "Answer generated successfully.",
            "chat_id": chat.id,
            "user_message": {
                "id": user_message.id,
                "role": user_message.role,
                "content": user_message.content,
                "created_at": user_message.created_at
            },
            "assistant_message": {
                "id": assistant_message.id,
                "role": assistant_message.role,
                "content": assistant_message.content,
                "created_at": assistant_message.created_at
            },
            "sources": sources
        }

    except HTTPException:
        raise

    except Exception:
        db.rollback()

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to generate answer. Please try again."
        )
