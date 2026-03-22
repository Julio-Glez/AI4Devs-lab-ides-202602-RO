# Development Guide

This guide provides step-by-step instructions for setting up the development environment and running tests for the LTI ATS system.

## 🚀 Setup Instructions

### Prerequisites

Ensure you have the following installed:
- **Node.js** (v16 or higher)
- **npm** (v8 or higher)
- **Docker** and **Docker Compose**
- **Git**

### 1. Clone the Repository

```bash
git clone git@github.com:LIDR-academy/AI4Devs-LTI-extended.git
cd AI4Devs-LTI-extended
```

### 2. Environment Configuration

Create environment files for both backend and frontend:

**Backend Environment** (`backend/.env`):
```env
# Database Configuration
DB_HOST=localhost
DB_PORT=5434
DB_USER=LTIdbUser
DB_PASSWORD=D1ymf8wyQEGthFR1E9xhCq
DB_NAME=LTIdb

# Application Configuration (default 3010 if PORT omitted; must match REACT_APP_API_URL)
PORT=3010
NODE_ENV=development

# Prisma Database URL
DATABASE_URL="postgresql://LTIdbUser:D1ymf8wyQEGthFR1E9xhCq@localhost:5434/LTIdb"

# CORS: browser origin allowed to call the API (default http://localhost:3000 if omitted)
FRONTEND_URL=http://localhost:3000
# Optional: comma-separated list instead of FRONTEND_URL (e.g. multiple dev URLs)
# ALLOWED_ORIGINS=http://localhost:3000,http://127.0.0.1:3000

# Rate limiting for POST /candidates and POST /upload (optional; defaults shown)
# RATE_LIMIT_WINDOW_MS=900000
# RATE_LIMIT_MAX=100
```

**Frontend Environment** (`frontend/.env`; copy from `frontend/env.sample`):
```env
REACT_APP_API_URL=http://localhost:3010
```

### 3. Database Setup (PostgreSQL with Docker)

Start the PostgreSQL database using Docker Compose:

```bash
# Start PostgreSQL container
docker-compose up -d

# Verify the database is running
docker-compose ps
```

The PostgreSQL database will be available at:
- **Host**: `localhost`
- **Port**: `5434` (mapped from container `5432`; see `docker-compose.yml`)
- **Database**: `LTIdb`
- **Username**: `LTIdbUser`
- **Password**: `D1ymf8wyQEGthFR1E9xhCq`

### 4. Backend Setup

```bash
# Navigate to backend directory
cd backend

# Install dependencies
npm install

# Generate Prisma client
npm run prisma:generate

# Apply the Prisma schema to the database (use when no migration history yet)
npx prisma db push

# Start the development server
npm run dev
```

The backend API listens on port **3010** by default (`PORT` in `.env` overrides it). It exposes `GET /`, `POST /upload` (multipart `file` for PDF/DOCX), and `POST /candidates` (JSON). **CORS** allows only origins listed in `FRONTEND_URL` or `ALLOWED_ORIGINS` (default `http://localhost:3000`). Align `REACT_APP_API_URL` in the frontend with the backend URL (including port). **Security middleware** includes Helmet, JSON body size limit (512 KB), per-route rate limiting on `POST /upload` and `POST /candidates`, and CV **magic-byte** validation so declared MIME types match file content.

Uploaded files are stored under `backend/uploads/` (created at runtime). In production, keep this directory off the public web root and serve downloads only through authenticated routes if required.

### 5. Frontend Setup

```bash
# Navigate to frontend directory (from project root)
cd frontend

# Install dependencies
npm install
```

Configure the API base URL for Create React App (must use the `REACT_APP_` prefix). Copy `frontend/env.sample` to `frontend/.env` and adjust if needed:

```env
REACT_APP_API_URL=http://localhost:3010
```

```bash
# Start the development server
npm start
```

The frontend application will be available at `http://localhost:3000` (default Create React App port).

**Implemented client routes**

| Path | Page |
|------|------|
| `/` | Recruiter dashboard (entry point with “Add candidate”) |
| `/candidates/new` | Add candidate form |

### 6. End-to-end testing (optional)

Cypress is described in `frontend-standards.mdc` for future E2E coverage. This repository currently runs **Jest** with **React Testing Library** for unit and component tests (see Frontend Testing below).

## 🧪 Testing

### Backend Testing

```bash
cd backend

# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Run tests with coverage
npm run test:coverage
```

### Frontend Testing

```bash
cd frontend

# Run Jest tests (React Testing Library)
npm test -- --watchAll=false
```

