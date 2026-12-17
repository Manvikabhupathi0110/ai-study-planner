# 🎓 AI Study Planner Application

> An intelligent, personalized student learning and productivity platform with a resilient **Dual-Provider AI Architecture** featuring **Groq (Primary)** and **Google Gemini (Secondary / Automatic Fallback)**, automated timetable scheduling, active recall quizzes, spaced repetition, concept mind maps, and academic progress tracking.

---

## 🌟 Key Features (SRS v1.0 Compliant)

| Module | Feature ID | Capability |
| :--- | :--- | :--- |
| **Authentication & Profile** | FR-01 / FR-15 | Secure JWT-based auth, bcrypt password hashing, study preference settings (daily target hours, preferred time slots, break intervals), cascade account deletion. |
| **Interactive Dashboard** | FR-02 | Real DB-driven metrics: weekly study hours, syllabus completion rate, overdue tasks counter, upcoming exams ticker, quick-action navigation. |
| **Subject & Syllabus Tracker** | FR-03 / FR-04 | High/Medium/Low priority subjects, target hours, chapters, and topics with multi-state progress (`Not Started`, `In Progress`, `Completed`) and automatic completion timestamps. |
| **Smart Timetable Generator** | FR-05 | AI-driven and deterministic scheduler balancing study preferences, spaced repetition, priority subjects, and exam dates without scheduling collisions. Includes **Reschedule Missed Sessions** engine. |
| **Tasks & Assignment Manager** | FR-06 | Assignment, Project, Reading, and Revision tasks with due dates, priority tags, and automated overdue detection. |
| **Interactive Study Timer** | FR-10 | Real-time Pomodoro / Stopwatch study session timer logging duration directly to user analytics with topic tagging and reflections. |
| **AI Study Assistant** | FR-07 | Multi-turn contextual tutor supporting different explanation levels (Beginner, Intermediate, Advanced) and pedagogical styles (Simple, Detailed, Step-by-Step, Practice Questions). |
| **AI Quiz Generator & Evaluator** | FR-08 | Generates Multiple Choice & True/False quizzes based on subject, chapter, or uploaded notes. Includes instant auto-grading, explanations, score percentages, and attempt logs. |
| **AI Academic Summarizer** | FR-09 | Extracts text from uploaded lecture PDFs or notes; generates Quick, Detailed, Exam-Oriented, or Key-Terms summaries with high-yield takeaways. |
| **Revision & Spaced Repetition** | FR-16 | Active recall flashcards with 3D flip card viewer, mastery tracking, and spaced-repetition notes with automated review intervals (1, 3, 7, 14, 30 days). |
| **Interactive Mind Maps** | FR-16 | Visual topological mind maps with color-coded nodes, collapsible branches, and responsive canvas rendering. |
| **Audio Transcripts** | FR-16 | Audio lecture file processing powered by Groq Whisper (`whisper-large-v3-turbo`) with Google Gemini audio failover. |
| **Goals & Habit Tracker** | FR-12 | Daily and weekly study targets, consistency streaks, habit progress bars, and completion tracking. |
| **Academic Calendar & Planner** | FR-13 | Centralized event manager for exams, assignments, and study sessions with countdown tickers and preparation checklists. |
| **Personalized AI Recommendations**| FR-14 | Actionable study advice derived from student analytics (weak subjects, overdue tasks, exam proximities) with explicit reasoning. |
| **In-App Notifications** | FR-11 | Real-time system notifications for impending deadlines, exam alerts, and milestone celebrations. |

---

## ⚡ Dual-Provider AI Architecture

The application implements a resilient, fault-tolerant AI provider gateway:

```mermaid
flowchart TD
    Student[Client Request: Quiz / Tutor / Summary / Timetable / MindMap] --> Manager[Centralized AI Provider Manager]
    Manager --> CheckPrimary{Groq Primary Configured?}
    CheckPrimary -->|Yes| GroqCall[Call Groq SDK: qwen/qwen3.8-27b]
    CheckPrimary -->|No| GeminiCall[Call Google Gemini: gemini-3.5-flash-lite]

    GroqCall -->|Success 200| UsageLog[Log Metrics to MongoDB Atlas AIUsageLog]
    GroqCall -->|Error: 429 RateLimit / 5xx / Timeout| FallbackEligible{Fallback Eligible?}

    FallbackEligible -->|Yes| GeminiCall
    FallbackEligible -->|No: 401/403 Auth Error| ConfigError[Report Configuration Error Immediately]

    GeminiCall -->|Success 200| UsageLog
    GeminiCall -->|Error| FallbackLocal[Local Rule Engine - Zero Crash Guarantee]

    UsageLog --> Return[Return Standardized JSON / Markdown to Frontend]
    FallbackLocal --> Return
```

### Why Groq as Primary?
- **Speed & Low Latency**: Groq's LPU (Language Processing Unit) architecture delivers generation speeds of 300+ tokens/second.
- **Cost-Efficiency & On-Demand**: Models like `qwen/qwen3.8-27b` and `openai/gpt-oss-120b` offer outstanding reasoning and strict JSON schema generation under free/developer tiers.
- **Native Whisper Audio**: Dedicated high-speed speech-to-text (`whisper-large-v3-turbo`) for lecture transcription.

### Why Google Gemini as Secondary / Fallback?
- **High Availability & Massive Context**: Google Gemini (`gemini-3.5-flash-lite`) provides exceptional multimodal comprehension and deep reasoning.
- **Automated Failover**: If Groq encounters rate limits (HTTP 429), temporary server downtime (500/502/503/504), network timeouts, or capacity constraints, requests automatically route to Gemini without interrupting the student experience.

### Failover & Decision Rules
1. **Eligible for Fallback**: HTTP 429 (rate limits), HTTP 500/502/503/504, request timeouts, network dropouts.
2. **Ineligible for Fallback**: HTTP 401/403 (invalid API keys/authentication errors) and HTTP 400 (malformed request). These immediately report clear configuration feedback without retry loops.
3. **Usage Tracking**: Every request records provider, model, token counts, and response latency to the `aiusagelogs` collection in MongoDB Atlas.

---

## 🛠️ Technology Stack

- **Backend**: Node.js, Express.js (ES Modules)
- **Database**: MongoDB Atlas with Mongoose ODM (includes zero-config in-memory fallback for local development)
- **Primary AI Provider**: Groq SDK (`groq-sdk`)
- **Secondary AI Provider**: Google Generative AI (`@google/generative-ai`)
- **Frontend**: React 18, Vite, Tailwind CSS, Lucide React, Recharts, React Markdown
- **Security**: JWT Bearer Tokens, Bcrypt password hashing, Helmet HTTP headers, CORS whitelisting, Multer file type/size validation

---

## 📂 Project Architecture

```
ai-study-planner/
├── backend/
│   ├── src/
│   │   ├── config/             # DB connection with Atlas & in-memory fallback
│   │   ├── controllers/        # 20 Express controllers handling all SRS endpoints
│   │   ├── middleware/         # Auth guard, Multer upload limits, error handler
│   │   ├── models/             # 21 Mongoose schemas (User, AIUsageLog, Subject, etc.)
│   │   ├── routes/             # RESTful API route definitions
│   │   ├── services/
│   │   │   ├── ai/
│   │   │   │   ├── aiProviderManager.js  # Unified AI gateway & failover orchestrator
│   │   │   │   ├── groqService.js        # Groq SDK chat & Whisper audio integration
│   │   │   │   ├── geminiService.js      # Google Gemini SDK chat & audio integration
│   │   │   │   └── aiFallbackHandler.js  # Error categorization & retry logic
│   │   │   ├── aiQuizService.js
│   │   │   ├── aiStudyAssistantService.js
│   │   │   ├── aiSummaryService.js
│   │   │   ├── aiMindMapService.js
│   │   │   ├── aiRevisionService.js
│   │   │   ├── aiTimetableService.js
│   │   │   ├── aiTranscriptService.js
│   │   │   └── pdfExtractionService.js
│   │   └── server.js           # Express app, static SPA serving, error middleware
│   ├── scripts/
│   │   ├── test-ai-providers.js# Comprehensive AI provider & fallback test suite (Tests 1-7)
│   │   └── verify-all.js       # End-to-end 29-point system verification suite
│   ├── uploads/                # Managed storage for uploaded PDFs and audio files
│   ├── .env.example            # Backend environment template
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── api/client.js       # Axios instance with Bearer token interceptor
│   │   ├── components/         # Reusable UI (Sidebar, Navbar, Modals, Timers, Cards)
│   │   ├── context/            # AuthContext managing user session & tokens
│   │   ├── pages/              # 17 interactive pages covering all SRS modules
│   │   ├── App.jsx             # React Router with Public & Protected route guards
│   │   └── main.jsx
│   ├── dist/                   # Production build output
│   └── package.json
├── render.yaml                 # Infrastructure-as-code Blueprint for Render
├── .env.example                # Root environment variables guide
├── .gitignore                  # Security guard preventing secret/credential leaks
└── package.json                # Root orchestration scripts
```

---

## 🚀 Quick Start (Local Setup)

### Prerequisites
- Node.js (v18.0.0 or higher)
- npm (v9.0.0 or higher)

### 1. Clone & Install Dependencies
Run the unified installer from the project root:
```bash
git clone <your-repository-url>
cd ai-study-planner

# Install dependencies for both backend and frontend
npm run install:all
```

### 2. Configure Environment Variables
Copy `.env.example` to `backend/.env`:
```bash
cp .env.example backend/.env
```

Open `backend/.env` and configure your credentials:

```ini
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173

# MongoDB Connection (MongoDB Atlas or local MongoDB)
MONGODB_URI=mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/study_planner?retryWrites=true&w=majority

# JWT Authentication Secret (Choose a strong random key)
JWT_SECRET=super_secure_random_jwt_key_32_characters_minimum
JWT_EXPIRES_IN=7d

# Primary AI Provider: Groq (https://console.groq.com/keys)
GROQ_API_KEY=gsk_your_groq_api_key_here
GROQ_MODEL=qwen/qwen3.8-27b
GROQ_AUDIO_MODEL=whisper-large-v3-turbo

# Secondary / Fallback AI Provider: Google Gemini (https://aistudio.google.com/app/apikey)
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-3.5-flash-lite

# AI Orchestration Settings
AI_PRIMARY_PROVIDER=groq
AI_FALLBACK_PROVIDER=gemini
AI_MAX_RETRIES=2
AI_REQUEST_TIMEOUT=30000
```

---

## 💻 Running the Application

### Development Mode (Concurrent Frontend & Backend)
Open two terminal windows:

**Terminal 1 (Backend Server):**
```bash
cd backend
npm run dev
# Running on http://localhost:5000
```

**Terminal 2 (Frontend Vite Dev Server):**
```bash
cd frontend
npm run dev
# Running on http://localhost:5173
```

Navigate to `http://localhost:5173` in your browser.

---

### Production Mode (Unified Single-Service)
```bash
# 1. Build the frontend
npm run build

# 2. Start the unified production server
npm start
```
The Express server serves both the REST API at `/api/*` and the compiled single-page application at `http://localhost:5000/`.

---

## 🧪 Automated Verification Suites

### 1. AI Provider & Fallback Test Suite (`test-ai-providers.js`)
Validates all 7 provider test requirements:
```bash
node backend/scripts/test-ai-providers.js
```
- **Test 1**: Normal Groq operation (verifies response, token counting, and AIUsageLog).
- **Test 2**: Groq rate limit (HTTP 429) simulation -> verifies automatic switch to Gemini.
- **Test 3**: Groq temporary failure (HTTP 503) simulation -> verifies automatic switch to Gemini.
- **Test 4**: Both providers unavailable -> verifies graceful response without application crash.
- **Test 5**: Invalid credentials -> verifies 401 configuration error without infinite retry loops.
- **Test 6**: Existing AI features verification (Quiz, Summary, MindMap, Revision, Study Assistant).
- **Test 7**: Security audit -> verifies keys are never leaked to frontend code or public logs.

### 2. Full System Verification (`verify-all.js`)
Validates all 16 SRS functional modules (FR-01 through FR-16):
```bash
node backend/scripts/verify-all.js
```

---

## ☁️ Deploying to Render

### Option A: Blueprint Deploy (Recommended)
1. Push this repository to your GitHub or GitLab account.
2. Sign in to [Render](https://render.com).
3. Click **New +** -> **Blueprint**.
4. Connect your repository. Render automatically reads [`render.yaml`](file:///home/user/Downloads/ai-study-planner/render.yaml).
5. Enter your environment variables in the Render dashboard:
   - `MONGODB_URI`: Your MongoDB Atlas connection URI.
   - `GROQ_API_KEY`: Your Groq API key.
   - `GEMINI_API_KEY`: Your Google Gemini API key.
   - `JWT_SECRET`: (Auto-generated by Render blueprint or enter custom key).
6. Click **Apply**.

---

### Option B: Manual Web Service Setup
1. On Render, click **New +** -> **Web Service**.
2. Connect your repository.
3. Configure settings:
   - **Environment**: `Node`
   - **Build Command**: `npm run build`
   - **Start Command**: `npm start`
4. Add the following **Environment Variables**:
   | Key | Default Value | Description |
   | :--- | :--- | :--- |
   | `NODE_ENV` | `production` | Enables production optimizations & static asset serving |
   | `PORT` | `10000` | Port automatically assigned by Render |
   | `MONGODB_URI` | `mongodb+srv://...` | MongoDB Atlas cluster connection string |
   | `JWT_SECRET` | `32+ char key` | Secret used to sign authentication tokens |
   | `JWT_EXPIRES_IN` | `7d` | Token expiration duration |
   | `GROQ_API_KEY` | `gsk_...` | Groq API Key |
   | `GROQ_MODEL` | `qwen/qwen3.8-27b` | Primary high-speed reasoning model |
   | `GROQ_AUDIO_MODEL` | `whisper-large-v3-turbo`| Audio lecture transcription model |
   | `GEMINI_API_KEY` | `your_key` | Google Gemini API Key |
   | `GEMINI_MODEL` | `gemini-3.5-flash-lite` | Secondary fallback model |
   | `AI_PRIMARY_PROVIDER` | `groq` | Default AI provider |
   | `AI_FALLBACK_PROVIDER` | `gemini` | Automatic fallback AI provider |
5. Click **Create Web Service**.

---

## 🔐 Security & Best Practices

- **Strict Secret Isolation**: Secrets (`MONGODB_URI`, `GROQ_API_KEY`, `GEMINI_API_KEY`, `JWT_SECRET`) are loaded exclusively into backend server runtime memory and are **never** bundled or exposed to frontend code.
- **Bcrypt Password Security**: Passwords are salted and hashed with bcrypt (10 rounds) before persistence. Plaintext passwords are never stored or logged.
- **Data Isolation**: All queries enforce student ownership scoping (`userId: req.user._id`), preventing unauthorized data access between students.
- **Sanitized Uploads**: Multer validates allowed MIME types (`application/pdf`, audio formats) and enforces file size limits (15MB for documents, 25MB for audio).

---

## 📄 License
This project is licensed under the MIT License.
