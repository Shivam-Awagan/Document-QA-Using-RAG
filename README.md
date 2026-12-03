# AskWise AI — RAG Pipeline with FastAPI, React, MySQL & Docker (Azure-ready)

AskWise AI is a Retrieval-Augmented Generation (RAG) application that allows users to upload PDF documents and ask questions based on their content.

The project uses FastAPI for the backend, React + Vite for the frontend, MySQL for user authentication and application data, Pinecone for vector storage, and Groq for LLM-powered answers.

## Project Structure

```text
AskWise_AI/
│
├── main.py
├── config.py
├── database/
│   ├── db.py
│   └── models.py
│
├── routers/
│   ├── auth_routes.py
│   ├── chat_routes.py
│   └── document_routes.py
│
├── pipeline.py
├── loaders/
├── splitters/
├── embeddings/
├── vectorstores/
├── generators/
│
├── data/
│   └── (Uploaded PDF files)
│
├── frontend/
│   ├── src/
│   ├── public/
│   ├── package.json
│   └── vite.config.js
│
├── requirements.txt
├── Dockerfile
├── docker-compose.yml
├── .dockerignore
├── .gitignore
├── .env.example
└── README.md
```

*Note: The structure above represents the main project components. Keep the actual filenames and folder names consistent with your project.*

## 1. Run Locally (Without Docker)

### Backend

Install the Python dependencies:

```bash
pip install -r requirements.txt
```

Create your environment file:

```bash
# Copy the example configuration
copy .env.example .env
```

Configure the required environment variables in `.env`, including:

- MySQL database connection
- JWT secret key
- Pinecone API key and index name
- Groq API key and model

**Important:** Make sure your MySQL server is running and the `rag_app` database is available before starting the backend.

Start the FastAPI backend:

```bash
uvicorn main:app --reload
```

Backend URL:

**http://localhost:8000**

Swagger API documentation:

**http://localhost:8000/docs**

### Frontend

Open another terminal and navigate to the frontend directory:

```bash
cd frontend
```

Install dependencies:

```bash
npm install
```

Start the React development server:

```bash
npm run dev
```

Frontend URL:

**http://localhost:5173**

## 2. Run with Docker

The project uses Docker Compose to run the application services together.

Services include:

- **FastAPI:** Backend application.
- **React + Vite:** Frontend application.
- **MySQL 8.4:** Database for users, chats, messages, and document metadata.

Build and start the containers:

```bash
docker compose up --build
```

To run containers in the background:

```bash
docker compose up --build -d
```

To check running containers:

```bash
docker compose ps
```

To view logs:

```bash
docker compose logs -f
```

To stop the containers:

```bash
docker compose down
```

MySQL data is persisted using a Docker volume.

Uploaded PDF files are stored in the configured data directory and should be persisted using a Docker volume or Azure persistent storage.

## 3. Deploying to Azure

The FastAPI backend can be containerized and deployed using:

- **Azure Container Apps** — Deploy the backend container with environment variables and secrets.
- **Azure App Service (Web App for Containers)** — Host the backend Docker image.
- **Azure Container Instances** — Run the backend container for a simple deployment.

### Deployment considerations

1. Build the backend Docker image using the Dockerfile.
2. Push the image to Azure Container Registry (ACR).
3. Deploy the image to the selected Azure service.
4. Configure environment variables and API keys securely.
5. Configure the MySQL database connection.
6. Ensure Pinecone and Groq are accessible through outbound internet connectivity.
7. Configure persistent storage for uploaded PDF files.

**Important:** The Dockerfile builds the FastAPI backend. The React frontend and MySQL database must also be deployed and configured appropriately. The local Docker Compose configuration is intended for running the services together locally; it is not a replacement for production Azure infrastructure.

## 4. API Reference

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/health` | Backend health check |
| POST | `/api/auth/signup` | Register a new user |
| POST | `/api/auth/login` | Authenticate a user |
| POST | `/api/ingest` | Upload and ingest PDF documents, if exposed by the current backend |
| POST | `/api/ask` | Ask questions using the RAG pipeline, if exposed by the current backend |
| GET | `/api/documents/` | Retrieve the authenticated user's documents |
| DELETE | `/api/documents/{document_id}` | Delete a document |

Refer to the FastAPI Swagger documentation at `/docs` for the actual request bodies, response formats, and registered routes.

## 5. Notes

- **MySQL:** Stores user accounts, authentication-related data, chats, messages, and document metadata.
- **Pinecone:** Stores document embeddings and supports semantic similarity search. User-specific namespaces are used to separate vector data.
- **Groq:** Provides LLM inference for generating answers from retrieved document context.
- **Sentence Transformers:** Generates embeddings for uploaded PDF content.
- **Document Storage:** Uploaded PDFs are stored in the application's configured data directory.
- **Authentication:** JWT-based authentication uses HTTP-only cookies.
- **Docker:** The backend, frontend, and MySQL can run together using Docker Compose.
- **Azure:** Production deployment requires appropriate configuration for secrets, database connectivity, and persistent document storage.