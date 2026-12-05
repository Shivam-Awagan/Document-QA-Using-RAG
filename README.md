# AskWise AI — RAG Pipeline with FastAPI, React, MySQL, Pinecone & Docker (Azure-Ready)

AskWise AI is a Retrieval-Augmented Generation (RAG) application that allows users to upload PDF documents and ask questions based on their content.

The project uses **FastAPI** for the backend, **React + Vite** for the frontend, **MySQL** for authentication and application data, **Pinecone** for vector storage, and **Groq** for LLM-powered answers.

The application supports Docker-based deployment with separate backend and frontend containers and is designed with future Azure deployment in mind.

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
│   ├── package-lock.json
│   ├── vite.config.js
│   ├── Dockerfile
│   ├── nginx.conf
│   └── .dockerignore
│
├── requirements.txt
├── Dockerfile
├── docker-compose.yml
├── .dockerignore
├── .gitignore
├── .env.example
└── README.md
```

*Note: The structure above represents the main project components. Actual filenames and folders may vary depending on the implementation.*

## 1. Technologies Used

| Component | Technology |
|---|---|
| Frontend | React.js, Vite |
| Backend | Python, FastAPI |
| Database | MySQL 8.4 |
| Vector Database | Pinecone |
| LLM Provider | Groq |
| Embedding Model | Sentence Transformers |
| Containerization | Docker, Docker Compose |
| Web Server | Nginx |
| Cloud Deployment | Microsoft Azure |

## 2. Run Locally (Without Docker)

### Backend Setup

Install Python dependencies:

```bash
pip install -r requirements.txt
```

Create the environment file:

```cmd
copy .env.example .env
```

Configure the required environment variables in `.env`:

- MySQL database credentials and connection details
- JWT secret key
- Pinecone API key and index name
- Groq API key and model

Make sure your MySQL server is running and the `rag_app` database exists.

Start the FastAPI backend:

```bash
uvicorn main:app --reload
```

Backend URL:

http://localhost:8000

Swagger API documentation:

http://localhost:8000/docs

### Frontend Setup

Open another terminal:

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

http://localhost:5173

## 3. Run with Docker

The project uses Docker Compose to build and run the backend and frontend containers.

### Prerequisites

Make sure the following are installed:

- Docker Desktop
- Docker Compose
- MySQL 8.4 container
- Required API credentials for Groq and Pinecone

### MySQL Configuration

The application uses an existing MySQL Docker container named `rag-mysql`.

The MySQL container runs separately from the application's Docker Compose services.

Make sure the MySQL container is running:

```bash
docker start rag-mysql
```

Verify its status:

```bash
docker ps
```

The MySQL database `rag_app` should already exist.

The backend connects to MySQL through:

```text
host.docker.internal:3306
```

### Environment Configuration

Create your `.env` file in the project root:

```cmd
copy .env.example .env
```

Configure all required database credentials, API keys, and authentication secrets.

**Important:** Never upload your actual `.env` file or expose API keys and passwords on GitHub.

### Build and Start Containers

From the project root directory, execute:

```bash
docker compose up -d --build
```

This command builds and starts:

- **Backend:** FastAPI application
- **Frontend:** React application served through Nginx

### Check Running Containers

```bash
docker compose ps
```

### View Container Logs

View all service logs:

```bash
docker compose logs -f
```

View backend logs:

```bash
docker logs -f askwise-backend
```

View frontend logs:

```bash
docker logs -f askwise-frontend
```

### Rebuild Only the Frontend

If frontend files or Nginx configuration are updated:

```bash
docker compose up -d --build frontend
```

### Rebuild Only the Backend

If backend files are updated:

```bash
docker compose up -d --build backend
```

### Stop Containers

```bash
docker compose down
```

This stops and removes the backend and frontend Compose containers. The separately managed `rag-mysql` container is not removed by this command.

### Application URLs

| Service | URL |
|---|---|
| Frontend | http://localhost:3000 |
| Backend | http://localhost:8000 |
| Swagger API Docs | http://localhost:8000/docs |
| Backend Health Check | http://localhost:8000/api/health |

## 4. Docker Architecture

The application uses separate Docker containers for the frontend and backend.

```text
                 User / Browser
                       |
                       |
               localhost:3000
                       |
                       v
                Frontend Container
                  React + Nginx
                       |
                       | /api requests
                       v
                Backend Container
                   FastAPI
                       |
              +--------+--------+
              |                 |
              v                 v
         MySQL Container    RAG Pipeline
           rag-mysql             |
                                 |
                         +-------+-------+
                         |               |
                         v               v
                      Pinecone          Groq
```

### Container Responsibilities

**Frontend Container**
- Builds the React application.
- Uses Nginx to serve the production frontend.
- Forwards `/api/` requests to the FastAPI backend.
- Includes Nginx configuration for serving `.mjs` files with the correct JavaScript MIME type.

**Backend Container**
- Runs the FastAPI application.
- Handles authentication, document uploads, and chat requests.
- Connects to MySQL and Pinecone.
- Uses Groq for LLM-powered responses.

**MySQL Container**
- Runs separately from Docker Compose.
- Stores user accounts, chats, messages, and document metadata.

### Persistent PDF Storage

Uploaded PDF files are stored in the project's `data` directory.

Docker Compose mounts this directory into the backend container:

```yaml
volumes:
  - ./data:/app/data
```

This allows uploaded PDF files to remain available outside the backend container.

## 5. API Reference

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/health` | Backend health check |
| POST | `/api/auth/signup` | Register a new user |
| POST | `/api/auth/login` | Authenticate a user |
| POST | `/api/ingest` | Upload and ingest PDF documents, if exposed |
| POST | `/api/ask` | Ask questions using the RAG pipeline, if exposed |
| GET | `/api/documents/` | Retrieve user documents |
| DELETE | `/api/documents/{document_id}` | Delete a document |

Refer to the FastAPI Swagger documentation for the actual registered endpoints, request bodies, and response formats:

http://localhost:8000/docs

## 6. Deploying to Azure

The application is designed to support container-based deployment on Microsoft Azure.

Possible Azure services include:

- **Azure Container Registry (ACR):** Store Docker images.
- **Azure Container Apps:** Deploy containerized frontend and backend services.
- **Azure Database for MySQL:** Host the production MySQL database.
- **Azure App Service:** Alternative hosting option for containerized applications.
- **Azure Key Vault:** Securely manage API keys and application secrets.
- **Azure Storage:** Store uploaded PDF documents persistently.

### Deployment Considerations

1. Build the backend and frontend Docker images.
2. Push the images to Azure Container Registry.
3. Deploy the frontend and backend to the selected Azure services.
4. Configure environment variables and secrets securely.
5. Configure production MySQL connectivity.
6. Configure Pinecone and Groq credentials.
7. Configure persistent storage for uploaded PDF documents.
8. Configure frontend API routing and CORS for the production domains.

**Note:** The current Docker Compose configuration is intended for local deployment. Production Azure deployment requires appropriate cloud infrastructure and configuration.

## 7. Important Notes

- **MySQL:** Stores user accounts, authentication-related data, chats, messages, and document metadata.
- **Pinecone:** Stores document embeddings and supports semantic similarity search.
- **Groq:** Provides LLM inference for generating answers from retrieved document context.
- **Sentence Transformers:** Generates embeddings for uploaded PDF content.
- **Document Storage:** Uploaded PDFs are stored in the configured `data` directory.
- **Authentication:** JWT-based authentication uses HTTP-only cookies.
- **Docker:** Backend and frontend run in separate containers, while MySQL runs in an existing external container.
- **Nginx:** Serves the production frontend and forwards API requests to FastAPI.
- **Azure:** Production deployment requires secure secrets management, database connectivity, and persistent document storage.

## 8. Security

- Do not commit `.env` files to GitHub.
- Keep Groq and Pinecone API keys private.
- Use strong JWT secret keys.
- Do not upload passwords or database credentials.
- Use secure environment variables or a secret manager in production.

---

**AskWise AI — Intelligent Document Question Answering with Retrieval-Augmented Generation.**