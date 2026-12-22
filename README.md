# Paytm BoleGA — Merchant Financial Intelligence Assistant
**Your Business. Your Voice. Your Growth.**

Paytm BoleGA is an AI-powered, multilingual, voice-first merchant financial intelligence assistant designed for India's small merchants (Kirana stores, street vendors, tea stalls, salons, and local service providers).

Instead of forcing shopkeepers to navigate complex financial dashboards and loan forms, BoleGA lets them speak naturally in **Hindi, Hinglish, English, or Marathi** to understand their business cash flow, discover working-capital options, calculate exact repayments, explore business insurance, and track applications.

> **Simulated Demo Notice:** All merchant transactions, credit eligibility, loan offers, insurance policies, and claims in this prototype are simulated using seeded demo data for hackathon demonstration purposes. No real money is disbursed and no real lender approvals are issued.

---

## Core Modules

1. **Voice-Based Business Intelligence:** Daily, weekly, and monthly QR collection analytics, comparisons, best/weakest days, and natural-language summaries.
2. **Smart Financial Need Detection:** Connects spoken merchant needs with actual cash-flow patterns before suggesting financial options.
3. **Smart Business Loan Assistant:** Deterministic Flat & Reducing-balance repayment calculator, mock lender offer comparison, explicit consent confirmation, and application tracking.
4. **Business Protection Assistant:** Illustrative shop, stock, and equipment insurance discovery with clear coverage, exclusions, and claim registration.
5. **Post-Loan Financial Companion:** Upcoming instalment reminders, repayment history, outstanding balance, and status tracking.
6. **Role-Protected Admin Console:** Platform overview, loan applications, conversation analytics, and consent audit logs.

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, React Router, Recharts, Lucide Icons
- **Backend:** Node.js (v22+), Express, TypeScript, built-in `node:sqlite` (WAL mode), JWT authentication
- **Voice:** Browser Web Speech API (STT/TTS) for `hi-IN`, `en-IN`, and `mr-IN` with text input fallback and optional Sarvam AI integration

---

## Project Structure

```text
paytm7/
├── backend/
│   ├── src/
│   │   ├── db/            # SQLite connection, 16-table schema, and 90-day seed data
│   │   ├── middleware/    # JWT auth & role-based authorization
│   │   ├── routes/        # REST APIs (auth, merchant, analytics, conversations, loans, insurance, claims, repayments, admin)
│   │   ├── services/      # AI intent orchestrator, cashflow analytics, loan calculator, eligibility engine
│   │   └── index.ts       # Express server entry point
│   ├── tests/             # Unit tests (node:test)
│   └── .env.example
└── frontend/
    └── src/
        ├── components/    # AppLayout & shared UI
        ├── contexts/      # AuthContext
        ├── pages/         # 13 screens (Landing, Login, Dashboard, Assistant, BI, Credit, LoanDetails, Applications, Insurance, Claims, Repayments, Profile, Admin)
        └── services/      # API client & Web Speech voice service
```

---

## Local Setup & Run Commands (Windows PowerShell)

### 1. Start the Backend (Terminal 1)
```powershell
cd d:\projects\paytm7\backend
node .\node_modules\typescript\bin\tsc
node dist/index.js
```
The backend starts on `http://localhost:5000` (health check: `GET /api/health`).

### 2. Start the Frontend (Terminal 2)
```powershell
cd d:\projects\paytm7\frontend
node .\node_modules\vite\bin\vite.js
```
The frontend starts on `http://localhost:5173` and proxies `/api` requests to `http://localhost:5000`.

### 3. Run Backend Tests
```powershell
cd d:\projects\paytm7\backend
node --test tests/loanCalculator.test.mjs
```

### 4. Build Frontend for Production
```powershell
cd d:\projects\paytm7\frontend
node .\node_modules\typescript\bin\tsc -b
node .\node_modules\vite\bin\vite.js build
```

---

## Demo Credentials

Open `http://localhost:5173/login` and use one-click demo login:
- **Demo Merchant:** `Rahul Sharma` (`Rahul General Stores`, Mumbai, Hindi)
- **Demo Admin:** `BoleGA Admin` (Role-protected Admin Console at `/admin`)

---

## Judge Demonstration Flow

1. **Login** as **Rahul Sharma (Demo Merchant)**.
2. View the **Merchant Dashboard** (`/dashboard`) showing 30-day collections, daily average, 14-day trend chart, and recent QR transactions.
3. Open **Talk to BoleGA** (`/assistant`) and ask:
   - *"Meri dukaan ki sales kaisi chal rahi hain?"*
   - *"Mujhe stock kharidne ke liye ₹20,000 chahiye."*
   - Answer the tenure follow-up (e.g., *"3 mahine"*).
   - Ask: *"Agar main jaldi repay kar doon toh?"*
4. Click **Review & Confirm Application** on the illustrative loan offer card, review all fees and disclosures, check the explicit consent box, and submit.
5. View the generated reference number on **Application Tracking** (`/applications`).
6. Sign out, log in as **BoleGA Admin**, and verify the newly submitted application and consent log in `/admin`.

---

## Optional External API Credentials

Copy `backend/.env.example` to `backend/.env` to configure optional services:
- `GEMINI_API_KEY`: Optional LLM enhancement (falls back to deterministic orchestrator)
- `SARVAM_API_KEY`: Optional Sarvam AI STT/TTS (falls back to browser Web Speech API + text input)

---

## Security & Financial Safety

- All financial calculations (interest, fees, instalments, schedules) are executed deterministically on the backend—never by an LLM.
- Never requests or stores UPI PINs, OTPs, or banking passwords.
- Requires explicit user consent before submitting any simulated application, with all consents logged in `consent_logs`.
- Role-based authorization enforced on `/api/admin/*` endpoints...
