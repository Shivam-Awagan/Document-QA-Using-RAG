
import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Document, Page, pdfjs } from "react-pdf";
import "react-pdf/dist/Page/AnnotationLayer.css";
import "react-pdf/dist/Page/TextLayer.css";

pdfjs.GlobalWorkerOptions.workerSrc = new URL(
    "pdfjs-dist/build/pdf.worker.min.mjs",
    import.meta.url
).toString();

const API_URL = import.meta.env.VITE_API_BASE_URL || "";

function ChatDashboard() {
    const navigate = useNavigate();
    const fileInputRef = useRef(null);
    const messagesEndRef = useRef(null);
    const questionInputRef = useRef(null);
    const pdfScrollRef = useRef(null);
    const pdfPageRefs = useRef([]);

    // Application states
    const [chats, setChats] = useState([]);
    const [activeChat, setActiveChat] = useState(null);
    const [messages, setMessages] = useState([]);

    const [question, setQuestion] = useState("");
    const [expandedMessages, setExpandedMessages] = useState({});
    const [loading, setLoading] = useState(false);
    const [uploading, setUploading] = useState(false);

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [uploadedFiles, setUploadedFiles] = useState([]);
    const [user, setUser] = useState(null);
    const [showProfileMenu, setShowProfileMenu] = useState(false);
    const [documents, setDocuments] = useState([]);
    const [loadingDocuments, setLoadingDocuments] = useState(false);
    const [deletingDocumentId, setDeletingDocumentId] = useState(null);
    const [previewDocument, setPreviewDocument] = useState(null);
    const [previewPageNumber, setPreviewPageNumber] = useState(1);
    const [previewNumPages, setPreviewNumPages] = useState(0);
    const [previewScale, setPreviewScale] = useState(0.8);
    const [previewRotation, setPreviewRotation] = useState(0);
    const [showPdfText, setShowPdfText] = useState(true);

    // ==========================================
    // LOAD USER CHATS
    // ==========================================

    const loadChats = async () => {
        try {
            const response = await fetch(`${API_URL}/api/chats/`, {
                method: "GET",
                credentials: "include"
            });

            if (response.status === 401) {
                navigate("/login");
                return;
            }

            if (!response.ok) {
                throw new Error("Failed to load chats.");
            }

            const data = await response.json();
            setChats(data.chats || []);

        } catch (err) {
            setError(err.message);
        }
    };

    // ==========================================
    // LOAD USER PROFILE
    // ==========================================

    const loadUserProfile = async () => {
        try {
            const response = await fetch(`${API_URL}/api/auth/me`, {
                credentials: "include"
            });

            if (response.status === 401) {
                navigate("/login");
                return;
            }

            if (!response.ok) {
                throw new Error("Failed to load profile.");
            }

            const data = await response.json();
            setUser(data);

        } catch (err) {
            setError(err.message);
        }
    };

    // ==========================================
    // LOAD UPLOADED DOCUMENTS
    // ==========================================

    const loadDocuments = async () => {
        setLoadingDocuments(true);

        try {
            const response = await fetch(`${API_URL}/api/documents/`, {
                method: "GET",
                credentials: "include"
            });

            if (response.status === 401) {
                navigate("/login");
                return;
            }

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.detail || "Failed to load documents.");
            }

            setDocuments(data.documents || []);

        } catch (err) {
            setError(err.message);
        } finally {
            setLoadingDocuments(false);
        }
    };

    // Load chats and user profile when dashboard opens
    useEffect(() => {
        loadChats();
        loadUserProfile();
        loadDocuments();
    }, []);

    // Automatically scroll to latest message
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({
            behavior: "smooth"
        });
    }, [messages]);

    // Automatically adjust question input height as text changes
    useEffect(() => {
        const textarea = questionInputRef.current;

        if (textarea) {
            textarea.style.height = "auto";
            textarea.style.height = `${Math.min(textarea.scrollHeight, 150)}px`;
        }
    }, [question]);

    // ==========================================
    // CREATE NEW CHAT
    // ==========================================

    const createChat = async () => {
        setError("");
        setSuccess("");

        try {
            const response = await fetch(`${API_URL}/api/chats/`, {
                method: "POST",
                credentials: "include",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    title: "New Chat"
                })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.detail || "Unable to create chat.");
            }

            const newChat = data.chat;

            setChats(prev => [newChat, ...prev]);
            setActiveChat(newChat);
            setMessages([]);

        } catch (err) {
            setError(err.message);
        }
    };

    // ==========================================
    // OPEN EXISTING CHAT
    // ==========================================

    const openChat = async (chatId) => {
        setError("");
        setSuccess("");

        try {
            const response = await fetch(
                `${API_URL}/api/chats/${chatId}`,
                {
                    credentials: "include"
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.detail || "Unable to open chat.");
            }

            const selectedChat = chats.find(
                chat => chat.id === chatId
            );

            setActiveChat(selectedChat || data.chat);
            setMessages(data.messages || []);

        } catch (err) {
            setError(err.message);
        }
    };

    // ==========================================
    // RENAME CHAT
    // ==========================================

    const renameChat = async (chat) => {
        const newTitle = window.prompt(
            "Enter new chat title:",
            chat.title
        );

        if (!newTitle || !newTitle.trim()) return;

        try {
            const response = await fetch(
                `${API_URL}/api/chats/${chat.id}`,
                {
                    method: "PATCH",
                    credentials: "include",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        title: newTitle.trim()
                    })
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.detail || "Rename failed.");
            }

            setChats(prev =>
                prev.map(item =>
                    item.id === chat.id
                        ? { ...item, title: data.chat.title }
                        : item
                )
            );

            if (activeChat?.id === chat.id) {
                setActiveChat(prev => ({
                    ...prev,
                    title: data.chat.title
                }));
            }

        } catch (err) {
            setError(err.message);
        }
    };

    // ==========================================
    // DELETE CHAT
    // ==========================================

    const deleteChat = async (chatId) => {
        if (!window.confirm("Are you sure you want to delete this chat?")) {
            return;
        }

        try {
            const response = await fetch(
                `${API_URL}/api/chats/${chatId}`,
                {
                    method: "DELETE",
                    credentials: "include"
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.detail || "Delete failed.");
            }

            setChats(prev =>
                prev.filter(chat => chat.id !== chatId)
            );

            if (activeChat?.id === chatId) {
                setActiveChat(null);
                setMessages([]);
            }

        } catch (err) {
            setError(err.message);
        }
    };

    // ==========================================
    // SEND QUESTION TO RAG CHAT
    // ==========================================

    const sendQuestion = async (event) => {
        event.preventDefault();

        const trimmedQuestion = question.trim();

        if (!trimmedQuestion || !activeChat || loading) {
            return;
        }

        setLoading(true);
        setError("");
        setQuestion("");

        try {
            const response = await fetch(
                `${API_URL}/api/chats/${activeChat.id}/ask`,
                {
                    method: "POST",
                    credentials: "include",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        content: trimmedQuestion
                    })
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.detail || "Unable to generate answer."
                );
            }

            // Add user and assistant messages to the interface
            setMessages(prev => [
                ...prev,
                data.user_message,
                data.assistant_message
            ]);

            // Refresh chat history
            await loadChats();

        } catch (err) {
            setError(err.message);

            // Reload messages because the backend may
            // already have saved the user's question.
            try {
                const response = await fetch(
                    `${API_URL}/api/chats/${activeChat.id}`,
                    { credentials: "include" }
                );

                if (response.ok) {
                    const data = await response.json();
                    setMessages(data.messages || []);
                }
            } catch {
                // Keep the original error visible.
            }

        } finally {
            setLoading(false);
        }
    };

    // ==========================================
    // UPLOAD PDF DOCUMENTS
    // ==========================================

    const uploadPDFs = async (event) => {
        const files = Array.from(event.target.files || []);

        if (!files.length) return;

        const invalidFiles = files.filter(
            file => !file.name.toLowerCase().endsWith(".pdf")
        );

        if (invalidFiles.length) {
            setError("Please select PDF files only.");
            event.target.value = "";
            return;
        }

        setUploading(true);
        setError("");
        setSuccess("");

        try {
            const formData = new FormData();

            files.forEach(file => {
                formData.append("files", file);
            });

            const response = await fetch(
                `${API_URL}/api/ingest`,
                {
                    method: "POST",
                    credentials: "include",
                    body: formData
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.detail || "PDF upload failed.");
            }

            setUploadedFiles(data.files || []);
            await loadDocuments();

            setSuccess(
                `${data.total_files} PDF(s) uploaded successfully. ` +
                `${data.chunks_indexed} chunks indexed.`
            );

        } catch (err) {
            setError(err.message);

        } finally {
            setUploading(false);
            event.target.value = "";
        }
    };

    // ==========================================
    // PREVIEW UPLOADED DOCUMENT
    // ==========================================

    const previewDocumentFile = async (documentId, filename) => {
        setError("");

        try {
            const response = await fetch(
                `${API_URL}/api/documents/${documentId}/preview`,
                { credentials: "include" }
            );

            if (!response.ok) {
                const data = await response.json();
                throw new Error(data.detail || "Unable to preview document.");
            }

            const blob = await response.blob();
            const url = URL.createObjectURL(blob);
            setPreviewDocument({ url, filename });
            setPreviewPageNumber(1);
            setPreviewNumPages(0);
            setPreviewRotation(0);
            setPreviewScale(0.8);
            pdfPageRefs.current = [];
        } catch (err) {
            setError(err.message);
        }
    };

    const closeDocumentPreview = () => {
        if (previewDocument?.url) {
            URL.revokeObjectURL(previewDocument.url);
        }
        setPreviewDocument(null);
    };

    // ==========================================
    // DELETE UPLOADED DOCUMENT
    // ==========================================

    const deleteDocument = async (documentId, filename) => {
        const confirmed = window.confirm(
            `Are you sure you want to delete "${filename}"?`
        );

        if (!confirmed) return;

        setDeletingDocumentId(documentId);
        setError("");
        setSuccess("");

        try {
            const response = await fetch(
                `${API_URL}/api/documents/${documentId}`,
                {
                    method: "DELETE",
                    credentials: "include"
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.detail || "Document deletion failed.");
            }

            setDocuments(prev =>
                prev.filter(document => document.id !== documentId)
            );

            setSuccess(`"${filename}" was deleted successfully.`);

        } catch (err) {
            setError(err.message);
        } finally {
            setDeletingDocumentId(null);
        }
    };

    // ==========================================
    // LOGOUT
    // ==========================================

    const handleLogout = async () => {
        try {
            await fetch(`${API_URL}/api/auth/logout`, {
                method: "POST",
                credentials: "include"
            });
        } finally {
            navigate("/login", { replace: true });
        }
    };

    // ==========================================
    // DELETE USER ACCOUNT
    // ==========================================

    const handleDeleteAccount = async () => {
        const confirmed = window.confirm(
            "Are you sure you want to permanently delete your account and all your data?"
        );

        if (!confirmed) return;

        const password = window.prompt(
            "Enter your password to confirm account deletion:"
        );

        if (!password) return;

        try {
            const response = await fetch(
                `${API_URL}/api/auth/delete-account`,
                {
                    method: "DELETE",
                    credentials: "include",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({ password })
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.detail || "Account deletion failed.");
            }

            navigate("/login", { replace: true });

        } catch (err) {
            setError(err.message);
        }
    };

    // ==========================================
    // RENDER DASHBOARD
    // ==========================================

    return (
        <div style={styles.container}>
            <style>{`
                * {
                    scrollbar-width: thin;
                    scrollbar-color: #475569 transparent;
                    -ms-overflow-style: auto;
                }
                *::-webkit-scrollbar {
                    width: 5px;
                    height: 5px;
                }
                *::-webkit-scrollbar-track {
                    background: transparent;
                }
                *::-webkit-scrollbar-thumb {
                    background: #475569;
                    border-radius: 10px;
                }
                *::-webkit-scrollbar-thumb:hover {
                    background: #6366f1;
                }
            `}</style>

            {/* SIDEBAR */}
            <aside style={styles.sidebar}>

                <div style={styles.logo}>
                    <span style={styles.logoIcon}>✦</span>
                    AskWise AI
                </div>

                <button
                    style={styles.newChatButton}
                    onClick={createChat}
                >
                    + New Chat
                </button>

                <div style={styles.sidebarHeading}>
                    YOUR CONVERSATIONS
                </div>

                <div style={styles.chatList}>

                    {chats.map(chat => (
                        <div
                            key={chat.id}
                            style={{
                                ...styles.chatItem,
                                ...(activeChat?.id === chat.id
                                    ? styles.activeChat
                                    : {})
                            }}
                        >
                            <button
                                style={styles.chatName}
                                onClick={() => openChat(chat.id)}
                                title={chat.title}
                            >
                                <span>💬</span>
                                <span style={styles.chatTitle}>
                                    {chat.title}
                                </span>
                            </button>

                            <div style={styles.chatActions}>
                                <button
                                    title="Rename chat"
                                    style={styles.smallButton}
                                    onClick={() => renameChat(chat)}
                                >
                                    ✎
                                </button>

                                <button
                                    title="Delete chat"
                                    style={styles.smallButton}
                                    onClick={() => deleteChat(chat.id)}
                                >
                                    ×
                                </button>
                            </div>
                        </div>
                    ))}

                    {chats.length === 0 && (
                        <p style={styles.mutedText}>
                            No conversations yet.
                        </p>
                    )}

                </div>

                {/* UPLOADED DOCUMENTS */}
                <div style={styles.documentsSection}>
                    <div style={styles.sidebarHeading}>
                        YOUR DOCUMENTS
                    </div>

                    <div style={styles.documentList}>
                        {loadingDocuments ? (
                            <p style={styles.mutedText}>Loading documents...</p>
                        ) : documents.length === 0 ? (
                            <p style={styles.mutedText}>No documents uploaded.</p>
                        ) : (
                            documents.map(document => (
                                <div key={document.id} style={styles.documentItem}>
                                    <div style={styles.documentDetails}>
                                        <span style={styles.documentName} title={document.filename}>
                                            📄 {document.filename}
                                        </span>
                                        <span style={styles.documentStatus}>
                                            {document.status}
                                        </span>
                                    </div>

                                    <button
                                        title="Preview document"
                                        style={{ ...styles.documentDeleteButton, color: "#a5b4fc" }}
                                        onClick={() => previewDocumentFile(document.id, document.filename)}
                                        disabled={document.status !== "completed"}
                                    >
                                        View
                                    </button>

                                    <button
                                        title="Delete document"
                                        style={styles.documentDeleteButton}
                                        onClick={() => deleteDocument(document.id, document.filename)}
                                        disabled={
                                            deletingDocumentId === document.id ||
                                            document.status === "processing"
                                        }
                                    >
                                        {deletingDocumentId === document.id ? "..." : "×"}
                                    </button>
                                </div>
                            ))
                        )}
                    </div>
                </div>

                <div style={styles.sidebarBottom}>

                    {showProfileMenu && (
                        <div style={styles.profileMenu}>
                            <div style={styles.profileMenuInfo}>
                                <strong>{user?.name || "User"}</strong>
                                <span>{user?.email || ""}</span>
                            </div>

                            <button
                                style={styles.profileMenuButton}
                                onClick={handleLogout}
                            >
                                ↪ Logout
                            </button>

                            <button
                                style={styles.deleteAccountButton}
                                onClick={handleDeleteAccount}
                            >
                                🗑 Delete Account
                            </button>
                        </div>
                    )}

                    <button
                        style={styles.profileButton}
                        onClick={() => setShowProfileMenu(prev => !prev)}
                        aria-expanded={showProfileMenu}
                    >
                        <div style={styles.profileAvatar}>
                            {user?.name?.charAt(0).toUpperCase() || "U"}
                        </div>

                        <div style={styles.profileInfo}>
                            <strong>{user?.name || "Loading..."}</strong>
                            <span style={styles.profileEmail}>
                                {user?.email || ""}
                            </span>
                        </div>

                        <span style={styles.profileChevron}>
                            {showProfileMenu ? "⌄" : "⌃"}
                        </span>
                    </button>

                </div>

            </aside>

            {/* MAIN DASHBOARD */}
            <main style={{ ...styles.main, marginRight: previewDocument ? "44vw" : 0 }}>

                {/* HEADER */}
                <header style={styles.header}>
                    <div>
                        <h2 style={styles.headerTitle}>
                            {activeChat?.title || "AI Document Assistant"}
                        </h2>

                        <p style={styles.headerSubtitle}>
                            Ask questions about your uploaded documents
                        </p>
                    </div>

                    <button
                        style={styles.uploadButton}
                        onClick={() => fileInputRef.current?.click()}
                        disabled={uploading}
                    >
                        {uploading ? "Uploading..." : "＋ Upload PDFs"}
                    </button>

                    <input
                        ref={fileInputRef}
                        type="file"
                        accept=".pdf,application/pdf"
                        multiple
                        style={{ display: "none" }}
                        onChange={uploadPDFs}
                    />
                </header>

                {/* NOTIFICATIONS */}
                <div style={styles.notifications}>

                    {error && (
                        <div style={styles.error}>
                            {error}
                            <button
                                onClick={() => setError("")}
                                style={styles.dismissButton}
                            >
                                ×
                            </button>
                        </div>
                    )}

                    {success && (
                        <div style={styles.success}>
                            {success}
                            <button
                                onClick={() => setSuccess("")}
                                style={styles.dismissButton}
                            >
                                ×
                            </button>
                        </div>
                    )}

                </div>

                {/* UPLOADED FILES */}
                {uploadedFiles.length > 0 && (
                    <div style={styles.uploadedFiles}>
                        <strong>Recently uploaded:</strong>

                        {uploadedFiles.map(file => (
                            <div key={file.document_id}>
                                📄 {file.filename} — {file.chunks_indexed} chunks
                            </div>
                        ))}
                    </div>
                )}

                {/* CHAT MESSAGES */}
                <section style={styles.messagesArea}>

                    {!activeChat ? (
                        <div style={styles.welcome}>
                            <div style={styles.welcomeIcon}>✦</div>

                            <h1 style={styles.welcomeTitle}>
                                Welcome to AskWise AI
                            </h1>

                            <p style={styles.welcomeText}>
                                Your intelligent PDF assistant.
                                Upload documents and ask questions
                                to get AI-powered answers.
                            </p>

                            <button
                                style={styles.newChatButton}
                                onClick={createChat}
                            >
                                Start New Conversation
                            </button>
                        </div>
                    ) : messages.length === 0 ? (
                        <div style={styles.emptyChat}>
                            <h2>Start your conversation</h2>
                            <p>
                                Ask a question about your uploaded PDFs.
                            </p>
                        </div>
                    ) : (
                        <div style={styles.messagesList}>

                            {messages.map(message => (
                                <div
                                    key={message.id}
                                    style={{
                                        ...styles.message,
                                        ...(message.role === "user"
                                            ? styles.userMessage
                                            : styles.assistantMessage)
                                    }}
                                >
                                    <div style={styles.messageRole}>
                                        {message.role === "user"
                                            ? "YOU"
                                            : "ASKWISE AI"}
                                    </div>

                                    <div
                                        style={{
                                            ...styles.messageContent,
                                            ...(message.role === "user" &&
                                                (message.content || "").length > 400 &&
                                                !expandedMessages[message.id]
                                                ? styles.collapsedUserMessage
                                                : {})
                                        }}
                                    >
                                        {message.role === "assistant" ? (
                                            <ReactMarkdown
                                                remarkPlugins={[remarkGfm]}
                                                components={{
                                                    table: ({ children }) => (
                                                        <div style={{ overflowX: "auto", margin: "12px 0" }}>
                                                            <table style={{ borderCollapse: "collapse", width: "100%" }}>
                                                                {children}
                                                            </table>
                                                        </div>
                                                    ),
                                                    th: ({ children }) => (
                                                        <th style={{ border: "1px solid #475569", padding: "8px", textAlign: "left" }}>
                                                            {children}
                                                        </th>
                                                    ),
                                                    td: ({ children }) => (
                                                        <td style={{ border: "1px solid #475569", padding: "8px", textAlign: "left" }}>
                                                            {children}
                                                        </td>
                                                    )
                                                }}
                                            >
                                                {message.content || ""}
                                            </ReactMarkdown>
                                        ) : (
                                            message.content
                                        )}
                                    </div>

                                    {message.role === "user" &&
                                        (message.content || "").length > 400 && (
                                            <button
                                                type="button"
                                                style={styles.readMoreButton}
                                                onClick={() => setExpandedMessages(prev => ({
                                                    ...prev,
                                                    [message.id]: !prev[message.id]
                                                }))}
                                            >
                                                {expandedMessages[message.id] ? "Show less" : "Show more"}
                                            </button>
                                        )}

                                </div>
                            ))}

                            {loading && (
                                <div style={styles.loadingText}>
                                    AskWise AI is thinking...
                                </div>
                            )}

                            <div ref={messagesEndRef} />

                        </div>
                    )}

                </section>

                {/* QUESTION INPUT */}
                <footer style={styles.inputArea}>

                    <form
                        style={styles.inputForm}
                        onSubmit={sendQuestion}
                    >
                        <textarea
                            ref={questionInputRef}
                            placeholder={
                                activeChat
                                    ? "Ask anything about your documents..."
                                    : "Create a new chat to start asking questions"
                            }
                            value={question}
                            onChange={e => setQuestion(e.target.value)}
                            onKeyDown={e => {
                                if (e.key === "Enter" && !e.shiftKey) {
                                    e.preventDefault();
                                    sendQuestion(e);
                                }
                            }}
                            disabled={!activeChat || loading}
                            rows={1}
                            style={styles.questionInput}
                        />

                        <button
                            type="submit"
                            disabled={!activeChat || loading || !question.trim()}
                            style={styles.sendButton}
                        >
                            {loading ? "..." : "Send ↑"}
                        </button>
                    </form>

                    <p style={styles.footerNote}>
                        AI-generated answers may contain mistakes.
                        Verify important information with the source documents.
                    </p>

                </footer>

                {previewDocument && (
                    <div style={styles.previewOverlay}>
                        <div className="pdf-preview-modal" style={styles.previewModal}>
                            <div style={styles.previewHeader}>
                                <strong>{previewDocument.filename}</strong>
                                <button onClick={closeDocumentPreview} style={styles.previewCloseButton} aria-label="Close PDF preview">
                                    ×
                                </button>
                            </div>

                            <div style={styles.pdfToolbar}>
                                <div style={styles.pdfPageIndicator}>
                                    <input
                                        type="number"
                                        min="1"
                                        max={previewNumPages || 1}
                                        value={previewPageNumber}
                                        aria-label="PDF page number"
                                        title="Enter a page number and press Enter"
                                        style={styles.pdfPageInput}
                                        onChange={event => {
                                            const value = event.target.value;
                                            if (value === "") {
                                                setPreviewPageNumber("");
                                                return;
                                            }
                                            setPreviewPageNumber(Math.max(1, Math.min(previewNumPages || 1, Number(value))));
                                        }}
                                        onKeyDown={event => {
                                            if (event.key === "Enter") {
                                                const page = Math.max(1, Math.min(previewNumPages || 1, Number(previewPageNumber) || 1));
                                                pdfPageRefs.current[page - 1]?.scrollIntoView({ behavior: "smooth", block: "start" });
                                                setPreviewPageNumber(page);
                                                event.currentTarget.blur();
                                            }
                                        }}
                                        onBlur={() => {
                                            const page = Math.max(1, Math.min(previewNumPages || 1, Number(previewPageNumber) || 1));
                                            setPreviewPageNumber(page);
                                            pdfPageRefs.current[page - 1]?.scrollIntoView({ behavior: "smooth", block: "start" });
                                        }}
                                    />
                                    <span>/ {previewNumPages || 0}</span>
                                </div>
                                <span style={styles.pdfZoomDisplay} title="Hold Ctrl and scroll to zoom">
                                    {Math.round(previewScale * 100)}%
                                </span>
                                <span style={styles.pdfToolbarSpacer} />
                                <button
                                    style={styles.pdfIconButton}
                                    title="Download PDF"
                                    aria-label="Download PDF"
                                    onClick={() => {
                                        const downloadLink = document.createElement("a");
                                        downloadLink.href = previewDocument.url;
                                        downloadLink.download = previewDocument.filename;
                                        document.body.appendChild(downloadLink);
                                        downloadLink.click();
                                        downloadLink.remove();
                                    }}
                                >
                                    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                                        <path d="m7 10 5 5 5-5M12 15V3" />
                                    </svg>
                                </button>
                                <button
                                    style={styles.pdfIconButton}
                                    title="Toggle fullscreen"
                                    aria-label="Toggle fullscreen"
                                    onClick={() => {
                                        const viewer = document.querySelector(".pdf-preview-modal");
                                        if (!document.fullscreenElement) {
                                            viewer?.requestFullscreen?.();
                                        } else {
                                            document.exitFullscreen?.();
                                        }
                                    }}
                                >
                                    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                        <path d="M8 3H5a2 2 0 0 0-2 2v3M16 3h3a2 2 0 0 1 2 2v3M21 16v3a2 2 0 0 1-2 2h-3M3 16v3a2 2 0 0 0 2 2h3" />
                                    </svg>
                                </button>
                            </div>

                            <div
                                style={styles.pdfDocumentScroll}
                                ref={pdfScrollRef}
                                onWheel={event => {
                                    // Normal wheel scrolls the PDF; Ctrl/Command + wheel zooms.
                                    if (event.ctrlKey || event.metaKey) {
                                        event.preventDefault();
                                        const delta = event.deltaY < 0 ? 0.1 : -0.1;
                                        setPreviewScale(scale => Math.max(0.4, Math.min(2.5, +(scale + delta).toFixed(1))));
                                    }
                                }}
                                onScroll={event => {
                                    const pages = pdfPageRefs.current;
                                    const containerTop = event.currentTarget.getBoundingClientRect().top;
                                    let visiblePage = 1;
                                    pages.forEach((pageElement, index) => {
                                        if (pageElement && pageElement.getBoundingClientRect().top <= containerTop + 40) visiblePage = index + 1;
                                    });
                                    if (visiblePage !== previewPageNumber) setPreviewPageNumber(visiblePage);
                                }}
                            >
                                <Document
                                    file={previewDocument.url}
                                    onLoadSuccess={({ numPages }) => {
                                        setPreviewNumPages(numPages);
                                        pdfPageRefs.current = new Array(numPages);
                                    }}
                                    onLoadError={error => setError(`Unable to load PDF: ${error.message}`)}
                                    loading={<p style={styles.pdfLoading}>Loading PDF...</p>}
                                    error={<p style={styles.pdfLoading}>Unable to display this PDF.</p>}
                                >
                                    {Array.from(new Array(previewNumPages), (_, index) => (
                                        <div
                                            key={`pdf-page-${index + 1}`}
                                            ref={element => { pdfPageRefs.current[index] = element; }}
                                            style={styles.pdfPageWrapper}
                                        >
                                            <Page
                                                pageNumber={index + 1}
                                                scale={previewScale}
                                                rotate={previewRotation}
                                                renderTextLayer={showPdfText}
                                                renderAnnotationLayer
                                            />
                                        </div>
                                    ))}
                                </Document>
                            </div>
                        </div>
                    </div>
                )}

            </main>
        </div>
    );
}


// ==========================================
// DASHBOARD STYLES
// ==========================================

const styles = {
    container: {
        display: "flex",
        height: "100vh",
        background: "#0b1020",
        color: "#f1f5f9",
        fontFamily: "Inter, Arial, sans-serif",
        overflow: "hidden"
    },

    sidebar: {
        width: "280px",
        minWidth: "240px",
        background: "#111827",
        borderRight: "1px solid #263247",
        display: "flex",
        flexDirection: "column",
        padding: "22px 16px"
    },

    logo: {
        fontSize: "23px",
        fontWeight: "bold",
        marginBottom: "30px",
        display: "flex",
        alignItems: "center",
        gap: "10px"
    },

    logoIcon: {
        color: "#818cf8",
        fontSize: "28px"
    },

    newChatButton: {
        background: "#6366f1",
        color: "white",
        border: "none",
        padding: "13px",
        borderRadius: "9px",
        fontSize: "14px",
        fontWeight: "bold",
        cursor: "pointer"
    },

    sidebarHeading: {
        fontSize: "11px",
        color: "#94a3b8",
        marginTop: "30px",
        marginBottom: "12px",
        letterSpacing: "1px"
    },

    chatList: {
        flex: 1,
        overflowY: "auto"
    },

    chatItem: {
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "9px",
        borderRadius: "8px",
        marginBottom: "5px",
        gap: "5px"
    },

    activeChat: {
        background: "#263247"
    },

    chatName: {
        flex: 1,
        minWidth: 0,
        display: "flex",
        alignItems: "center",
        gap: "9px",
        background: "transparent",
        border: "none",
        color: "#e2e8f0",
        textAlign: "left",
        cursor: "pointer",
        fontSize: "13px"
    },

    chatTitle: {
        overflow: "hidden",
        textOverflow: "ellipsis",
        whiteSpace: "nowrap"
    },

    chatActions: {
        display: "flex",
        gap: "3px"
    },

    smallButton: {
        background: "transparent",
        color: "#94a3b8",
        border: "none",
        cursor: "pointer",
        fontSize: "16px"
    },

    mutedText: {
        color: "#64748b",
        fontSize: "13px"
    },

    documentsSection: {
        marginTop: "16px",
        marginBottom: "14px"
    },

    documentList: {
        maxHeight: "180px",
        overflowY: "auto"
    },

    documentItem: {
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: "6px",
        padding: "7px 5px",
        borderRadius: "7px",
        marginBottom: "4px",
        background: "#172033"
    },

    documentDetails: {
        display: "flex",
        flexDirection: "column",
        minWidth: 0,
        gap: "4px"
    },

    documentName: {
        overflow: "hidden",
        textOverflow: "ellipsis",
        whiteSpace: "nowrap",
        fontSize: "11px",
        color: "#e2e8f0"
    },

    documentStatus: {
        fontSize: "10px",
        color: "#94a3b8",
        textTransform: "capitalize"
    },

    documentDeleteButton: {
        background: "transparent",
        color: "#f87171",
        border: "none",
        cursor: "pointer",
        fontSize: "17px",
        flexShrink: 0
    },

    sidebarBottom: {
        position: "relative",
        flexShrink: 0,
        borderTop: "1px solid #263247",
        paddingTop: "15px",
        zIndex: 10
    },

    logoutButton: {
        width: "100%",
        padding: "12px",
        background: "transparent",
        color: "#fca5a5",
        border: "1px solid #374151",
        borderRadius: "8px",
        cursor: "pointer"
    },

    profileButton: {
        width: "100%",
        display: "flex",
        alignItems: "center",
        gap: "10px",
        padding: "10px",
        background: "transparent",
        border: "none",
        borderRadius: "8px",
        color: "#f1f5f9",
        cursor: "pointer",
        textAlign: "left"
    },

    profileAvatar: {
        width: "38px",
        height: "38px",
        minWidth: "38px",
        borderRadius: "50%",
        background: "#475569",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontWeight: "bold",
        fontSize: "16px"
    },

    profileInfo: {
        flex: 1,
        minWidth: 0,
        display: "flex",
        flexDirection: "column",
        gap: "4px",
        overflow: "hidden",
        fontSize: "13px"
    },

    profileEmail: {
        fontSize: "11px",
        color: "#94a3b8",
        overflow: "hidden",
        textOverflow: "ellipsis",
        whiteSpace: "nowrap"
    },

    profileChevron: {
        color: "#94a3b8",
        fontSize: "16px"
    },

    profileMenu: {
        position: "absolute",
        left: 0,
        right: 0,
        bottom: "calc(100% + 10px)",
        zIndex: 100,
        padding: "12px",
        background: "#1e293b",
        border: "1px solid #374151",
        borderRadius: "10px",
        boxShadow: "0 12px 30px rgba(0, 0, 0, 0.4)"
    },

    profileMenuInfo: {
        display: "flex",
        flexDirection: "column",
        gap: "5px",
        padding: "5px 5px 12px",
        borderBottom: "1px solid #374151",
        fontSize: "13px",
        overflowWrap: "anywhere"
    },

    profileMenuButton: {
        width: "100%",
        padding: "11px",
        marginTop: "8px",
        background: "transparent",
        color: "#e2e8f0",
        border: "none",
        textAlign: "left",
        cursor: "pointer"
    },

    deleteAccountButton: {
        width: "100%",
        padding: "11px",
        marginTop: "5px",
        background: "transparent",
        color: "#f87171",
        border: "none",
        textAlign: "left",
        cursor: "pointer"
    },

    previewOverlay: {
        position: "fixed",
        top: "6vh",
        right: "1.5vw",
        bottom: "6vh",
        width: "42vw",
        maxWidth: "640px",
        background: "#111827",
        display: "flex",
        justifyContent: "stretch",
        alignItems: "stretch",
        zIndex: 1000,
        border: "1px solid #374151",
        borderRadius: "10px",
        boxShadow: "-12px 0 30px rgba(0, 0, 0, 0.25)",
        overflow: "hidden"
    },

    previewModal: {
        width: "100%",
        height: "100%",
        background: "#111827",
        display: "flex",
        flexDirection: "column",
        overflow: "hidden"
    },

    previewHeader: {
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        padding: "12px 16px",
        borderBottom: "1px solid #374151"
    },

    previewCloseButton: {
        background: "transparent",
        color: "white",
        border: "none",
        fontSize: "24px",
        cursor: "pointer"
    },

    pdfToolbar: {
        height: "48px",
        minHeight: "48px",
        flex: "0 0 48px",
        boxSizing: "border-box",
        width: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "flex-end",
        gap: "12px",
        padding: "5px 12px",
        background: "#111827",
        color: "white",
        borderBottom: "1px solid #374151",
        position: "relative",
        zIndex: 5
    },

    pdfPageIndicator: {
        display: "inline-flex",
        alignItems: "center",
        gap: "6px",
        color: "white",
        fontSize: "13px",
        whiteSpace: "nowrap"
    },

    pdfPageInput: {
        width: "42px",
        height: "28px",
        boxSizing: "border-box",
        border: "1px solid #4b5563",
        borderRadius: "6px",
        background: "#374151",
        color: "white",
        textAlign: "center",
        fontSize: "13px",
        outline: "none"
    },

    pdfZoomDisplay: {
        minWidth: "52px",
        padding: "6px 10px",
        borderRadius: "18px",
        background: "#374151",
        color: "white",
        fontSize: "13px",
        textAlign: "center",
        fontVariantNumeric: "tabular-nums"
    },

    pdfIconButton: {
        width: "36px",
        height: "36px",
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        border: "none",
        borderRadius: "50%",
        background: "#374151",
        color: "white",
        cursor: "pointer",
        flex: "0 0 36px"
    },

    pdfToolbarSpacer: {
        flex: "1 1 auto"
    },

    pdfPageWrapper: {
        display: "flex",
        justifyContent: "center",
        marginBottom: "12px"
    },

    pdfToolbarDivider: {
        height: "22px",
        borderLeft: "1px solid #6b7280",
        margin: "0 4px"
    },

    pdfDocumentScroll: {
        flex: "1 1 auto",
        minHeight: 0,
        minWidth: 0,
        overflowY: "scroll",
        overflowX: "auto",
        scrollbarWidth: "thin",
        scrollbarColor: "#475569 transparent",
        background: "#525659",
        display: "block",
        padding: "14px 8px",
        overscrollBehavior: "contain"
    },

    pdfLoading: {
        color: "white",
        padding: "20px",
        textAlign: "center"
    },

    main: {
        flex: 1,
        minWidth: 0,
        display: "flex",
        flexDirection: "column"
    },

    header: {
        minHeight: "78px",
        padding: "15px 28px",
        borderBottom: "1px solid #263247",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: "15px"
    },

    headerTitle: {
        margin: 0,
        fontSize: "19px"
    },

    headerSubtitle: {
        color: "#94a3b8",
        fontSize: "12px",
        margin: "6px 0 0"
    },

    uploadButton: {
        background: "#263247",
        color: "white",
        border: "1px solid #475569",
        borderRadius: "8px",
        padding: "11px 16px",
        cursor: "pointer"
    },

    notifications: {
        padding: "0 25px"
    },

    error: {
        marginTop: "10px",
        background: "#7f1d1d",
        color: "#fecaca",
        padding: "10px",
        borderRadius: "7px"
    },

    success: {
        marginTop: "10px",
        background: "#14532d",
        color: "#bbf7d0",
        padding: "10px",
        borderRadius: "7px"
    },

    dismissButton: {
        float: "right",
        background: "transparent",
        border: "none",
        color: "inherit",
        cursor: "pointer"
    },

    uploadedFiles: {
        margin: "12px 25px 0",
        padding: "12px",
        background: "#172554",
        borderRadius: "8px",
        fontSize: "12px",
        lineHeight: "1.8"
    },

    messagesArea: {
        flex: 1,
        overflowY: "auto",
        padding: "25px"
    },

    welcome: {
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        alignItems: "center",
        textAlign: "center"
    },

    welcomeIcon: {
        fontSize: "55px",
        color: "#818cf8"
    },

    welcomeTitle: {
        fontSize: "30px",
        marginBottom: "5px"
    },

    welcomeText: {
        maxWidth: "450px",
        color: "#94a3b8",
        lineHeight: 1.7
    },

    emptyChat: {
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        alignItems: "center",
        color: "#94a3b8"
    },

    messagesList: {
        maxWidth: "900px",
        margin: "0 auto"
    },

    message: {
        padding: "17px",
        borderRadius: "12px",
        marginBottom: "18px",
        lineHeight: 1.7,
        whiteSpace: "pre-wrap",
        overflowWrap: "anywhere"
    },

    userMessage: {
        background: "#1e293b",
        display: "flex",
        flexDirection: "column",
        width: "fit-content",
        maxWidth: "70%",
        boxSizing: "border-box",
        marginLeft: "auto",
        marginRight: "0",
        padding: "12px 16px",
        whiteSpace: "pre-wrap",
        overflowWrap: "anywhere",
        height: "auto"
    },

    collapsedUserMessage: {
        display: "-webkit-box",
        WebkitBoxOrient: "vertical",
        WebkitLineClamp: 5,
        overflow: "hidden"
    },

    readMoreButton: {
        display: "block",
        alignSelf: "flex-start",
        marginTop: "8px",
        marginLeft: "0",
        padding: 0,
        background: "transparent",
        border: "none",
        color: "#a5b4fc",
        fontSize: "12px",
        fontWeight: "600",
        cursor: "pointer"
    },

    assistantMessage: {
        background: "#172554",
        marginRight: "8%"
    },

    messageRole: {
        fontSize: "10px",
        color: "#a5b4fc",
        fontWeight: "bold",
        marginBottom: "8px",
        letterSpacing: "1px"
    },

    messageContent: {
        fontSize: "14px"
    },

    loadingText: {
        color: "#a5b4fc",
        padding: "12px"
    },

    inputArea: {
        padding: "15px 25px",
        borderTop: "1px solid #263247"
    },

    inputForm: {
        maxWidth: "900px",
        margin: "0 auto",
        display: "flex",
        alignItems: "flex-end",
        gap: "10px",
        background: "#172033",
        border: "1px solid #475569",
        padding: "8px",
        borderRadius: "12px"
    },

    questionInput: {
        flex: 1,
        minWidth: 0,
        background: "transparent",
        color: "white",
        border: "none",
        outline: "none",
        padding: "10px",
        fontSize: "14px",
        resize: "none",
        overflowY: "auto",
        minHeight: "22px",
        maxHeight: "150px",
        lineHeight: 1.5,
        boxSizing: "border-box"
    },

    sendButton: {
        background: "#6366f1",
        color: "white",
        border: "none",
        borderRadius: "8px",
        padding: "0 22px",
        height: "44px",
        minHeight: "44px",
        flexShrink: 0,
        alignSelf: "flex-end",
        whiteSpace: "nowrap",
        cursor: "pointer",
        fontWeight: "bold"
    },

    footerNote: {
        textAlign: "center",
        color: "#64748b",
        fontSize: "10px",
        marginBottom: 0
    }
};

export default ChatDashboard;
