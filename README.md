# IT Support Copilot - React Client

A modern React frontend client built with Vite for the **Enterprise IT Support Agentic RAG Copilot**.

## Features

- ⚡ **Interactive Helpdesk Chat**: Direct, grounded IT support answers with formatted markdown, lists, and code blocks.
- 🔍 **Real-Time Agent Trace Inspector**: Side drawer visualizing live LangGraph state transitions, routing decisions, retrieval grading, and source evaluation.
- 🏷️ **Evidence Source & Citations**: Clearly displays whether an answer was grounded in the Private Company KB, External Web Search, or fallback LLM, including clickable reference citations.
- 📄 **Document Ingestion Drawer**: Upload and index new company IT manuals (.pdf, .txt, .md, .docx) directly into the Pinecone vector index with admin authentication.
- 💓 **Live Health Monitoring**: Proactively checks backend connectivity to `/api/health` with visual status dot.
- 🔀 **Vite Proxy & CORS Enabled**: Pre-configured reverse proxy to seamlessly communicate with FastAPI at `http://127.0.0.1:8000`.

## Quick Start

### 1. Install Dependencies
```bash
cd client
npm install
```

### 2. Run the Development Server
```bash
npm run dev
```

The client will start at: `http://localhost:5173`

### 3. Ensure Backend is Running
In the project root:
```bash
# Activate virtual environment if not active
# Windows PowerShell:
.\.venv\Scripts\Activate.ps1

# Run FastAPI backend with Uvicorn
uvicorn app.main:app --reload --port 8000
```

## Backend API Integration

The client communicates with the following endpoints exposed by FastAPI:
- `GET /api/health` - Backend service health status
- `POST /api/chat` - Submits employee question through the LangGraph agent
- `POST /api/ingest` - Ingests and chunks documents into Pinecone (Requires `X-Admin-Key` header)

Configuration can be customized via `.env` using `VITE_API_BASE_URL`.
