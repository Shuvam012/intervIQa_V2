# IntervIQa V2 - Project Tracker & Documentation

This file tracks the design decisions, implementation details, progress, and official documentation specifications of the **IntervIQa V2** platform. It serves as the single source of truth for the codebase.

---

## 📅 Project Metadata
* **Start Date:** June 27, 2026
* **OS:** Windows
* **Tech Stack:** Next.js 15 (Client), Node.js + Express + TypeScript (Server Microservices), PostgreSQL, Redis.

---

## 🛠️ System Architecture Diagram
```mermaid
graph TD
    User([User Client]) -->|HTTP/WS| Gateway[API Gateway: Port 5000]
    Gateway -->|Auth / Google OAuth| AuthService[Auth Service: Port 5001]
    Gateway -->|Resume Upload/Parsing| ResumeService[Resume Service: Port 5002]
    Gateway -->|Interview Orchestrator| InterviewService[Interview Service: Port 5003]
    Gateway -->|Feedback & Reports| ReportService[Report Service: Port 5004]

    AuthService --> DB[(PostgreSQL)]
    ResumeService --> DB
    InterviewService --> DB
    ReportService --> DB
    
    InterviewService --> Redis[(Redis Queue / Cache)]
```

---

## 🚦 Roadmap & Implementation Logs

### Phase 1: Foundations & Project Setup

#### 1. Project Initialization & Architecture Setup
* **Status:** ✅ Completed
* **Date:** June 27, 2026
* **Details:**
  - Create workspace directory structure for client/server microservices architecture.
  - Setup Next.js 15 client with App Router, TypeScript, and Tailwind CSS.
  - Setup Express + TypeScript API Gateway with rate limiting, logging, security headers (Helmet, CORS).
  - Setup Express + TypeScript Auth Service with Zod env validation, authentication, and secure logging.
  - Setup folder structures for `resume-service`, `interview-service`, and `report-service` (`src/controllers/`, `src/models/`, `src/routes/`, `src/services/`).
  - Created a global `.gitignore` file at the workspace root to exclude build artifacts, dependencies, environment files, and IDE settings.

#### 2. Database Design & Migration Setup
* **Status:** 🔴 Pending
* **Details:** Design PostgreSQL schemas for microservices and write migrations.

#### 3. Authentication & Google OAuth
* **Status:** 🔴 Pending
* **Details:** Implement signup, login, JWT authorization, and Google OAuth flow in `auth-service`.

---

## 📖 Complete Project Specifications (FRD/PRD/TSD)

### 1. Product Vision & Target Users
* **Vision:** Build a global AI Career Intelligence ecosystem that helps users prepare for interviews, improve communication, analyze career readiness, and receive personalized AI coaching.
* **Target Audience:** College students, freshers, software developers, HR candidates, sales/marketing professionals, banking candidates, and career switchers.
* **UI Style:** Matte graphite dark theme, Teal primary accent, Warm amber secondary accent. Minimal luxury interface.

### 2. Core Functional Requirements (FRD)
* **User Authentication:** Google OAuth, standard Email/Password register/login with JWT and Role-Based Access Control (RBAC).
* **Resume Upload & AI Analysis:** PDF/DOCX resume upload, ATS parsing, skills extraction, weakness detection, and role matching.
* **AI Adaptive Interview Flow:** 
  1. User configures experience level, target role, and interview category.
  2. AI conducts adaptive interviewing, sending follow-up questions based on previous answers.
  3. AI evaluates both content accuracy and communication fluency.
* **Voice & Communication Intelligence:** Voice interaction, speaking pace analysis, filler-word detection, and confidence scoring.
* **Live Coding Sandbox:** Interactive Monaco Editor, secure runtime execution sandbox, test cases evaluation, and complexity analysis (Time/Space complexity).

### 3. AI Gateway & Memory Engine
* **Gateway Orchestrator:** Dynamic routing between OpenAI, Groq, and Gemini, with automatic fallback and prompt versioning.
* **AI Memory:** Injects past weaknesses and historical context into ongoing interviews for a personalized, adaptive experience.

### 4. Database Model Designs
Proposed tables and relations (shared schema or database per service):
* `users` - Base user accounts and profile data.
* `resumes` - Stored parsing results, ATS scores, and suggestions.
* `interviews` - Session state, metadata, questions list, and status.
* `reports` - Evaluated answers, overall performance ratings, and weaknesses.
* `weak_areas` - Tracked skill deficiencies for AI memory injection.
* `subscriptions` - Pro and Enterprise plan management.
* `ai_feedback` - Granular scoring and tips from the evaluation engine.

### 5. Standard API Contracts
* **Gateway Entry Endpoint:** `http://localhost:5000/api/v1`
* **Authentication Service:**
  - `POST /auth/register` - Create user account.
  - `POST /auth/login` - Validate credentials and return tokens.
  - `POST /auth/google` - Process Google OAuth callback.
  - `GET /auth/me` - Get profile of currently authorized user.
* **Resume Service:**
  - `POST /resume/upload` - Secure file upload.
  - `GET /resume/analyze` - Execute ATS parser and return suggestions.
* **Interview Service:**
  - `POST /interviews/create` - Start a new session.
  - `POST /interviews/submit-answer` - Submit answer and get next adaptive question.
* **Report Service:**
  - `GET /reports/history` - User session overview.
  - `GET /reports/:id` - Detailed review, including AI feedback and communication score.

---

## 📝 Implementation Notes
* *Gateway Port:* `5000`
* *Auth Service Port:* `5001`
* *Resume Service Port:* `5002`
* *Interview Service Port:* `5003`
* *Report Service Port:* `5004`
