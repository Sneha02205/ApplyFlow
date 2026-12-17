# ApplyFlow — Internship & Job Application Tracker

> **Your job search, organized.**

A full-stack MERN application built for students and fresh graduates to track job and internship applications, manage interviews and deadlines, and analyze job search progress in one structured workspace.

## 🚀 Live Demo

**[Open ApplyFlow](https://client-theta-eight-43.vercel.app/)**

| Component | Link |
|---|---|
| Frontend | [Vercel Deployment](https://client-theta-eight-43.vercel.app/) |
| Backend | [Render Deployment](https://applyflow-vem7.onrender.com/) |
| API Health Check | [Check API Status](https://applyflow-vem7.onrender.com/api/health) |

**Tech Stack:** React · Node.js · Express · MongoDB Atlas

---

## 1. Problem Statement

During internship and full-time recruiting cycles, students often apply to dozens of roles across company career portals, LinkedIn, and referrals. Tracking statuses, application deadlines, interview dates, compensation notes, and recruiter details across spreadsheets or scattered notes leads to missed deadlines, duplicated effort, and poor visibility into application conversion rates.

## 2. Solution Overview

**ApplyFlow** centralizes the entire application lifecycle in a clean, secure SaaS web application backed by MongoDB Atlas and Express 5:
- Track every opportunity with structured metadata (`jobType`, `workMode`, `applicationStatus`, `applicationDate`, `deadline`, `interviewDate`, `salary`, `jobLink`, and `notes`).
- Monitor live metrics, status distributions, monthly activity trends, upcoming deadlines, and scheduled interviews from a personalized dashboard.
- Search, filter, sort, paginate, and inspect applications on desktop, tablet, or mobile.
- Protect user data with **HttpOnly JWT cookies**, **double-submit CSRF protection**, strict **CORS origin validation**, and **per-user query ownership enforcement**.

## 3. Key Features

- **Authentication & Session Security**
  - User registration with strength validation, login, logout, and profile updates.
  - Passwords hashed with `bcryptjs` (cost factor 12) and `select: false` in Mongoose.
  - Stateless JWT sessions stored in `HttpOnly` cookies (never `localStorage`).
  - Double-submit `HttpOnly` CSRF cookie + `X-CSRF-Token` header + `Origin`/`Referer` checks on all state-changing requests.
- **Dashboard & Analytics**
  - Live MongoDB aggregation (`GET /api/dashboard/stats`) with timezone-aware date boundaries.
  - Summary cards (`Total Applications`, `Interviews`, `Offers Received`, `Upcoming Deadlines`) and conversion rates (`Response Rate`, `Interview Conversion`, `Offer Rate`).
  - Interactive Recharts visualizations (`Applications by Status` bar chart and `Application Activity` area chart).
  - Quick-access panels for Recent Applications, Upcoming Deadlines, and Upcoming Interviews.
- **Job Application Management**
  - Full CRUD (`POST`, `GET`, `PUT`, `PATCH`, `DELETE`) scoped strictly to the authenticated user.
  - Search by company or job title (regex-escaped), multi-filter (`status`, `jobType`, `workMode`), sorting (`applicationDate`, `deadline`), and pagination.
  - Dedicated Application Details view with inline status updates and delete confirmation modal.
- **Schedule Calendar**
  - Monthly calendar grid and agenda view plotting interview dates and application deadlines with direct links to each application.

## 4. Technology Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 19, Vite, Tailwind CSS v4 (`@tailwindcss/vite`), React Router DOM, Axios, Lucide React, Recharts |
| **Backend** | Node.js, Express 5 (`type: "module"`), Mongoose 9, `bcryptjs`, `jsonwebtoken`, `express-validator`, `cookie-parser`, `cors`, `helmet`, `express-rate-limit` |
| **Database** | MongoDB Atlas |
| **Testing** | Node.js native test runner (`node --test`) for API integration tests; Vitest + React Testing Library for frontend tests |
| **Deployment** | Vercel (Frontend), Render (Backend), MongoDB Atlas (Database) |

## 5. Application Architecture

```text
┌───────────────────────────┐         HTTPS + Cookies + X-CSRF-Token         ┌─────────────────────────────┐
│   React 19 + Vite SPA     │ ─────────────────────────────────────────────► │   Express 5 REST API        │
│   (Vercel / localhost:5173│ ◄───────────────────────────────────────────── │   (Render / localhost:5000) │
│   Axios + AuthContext     │      JSON Responses + HttpOnly Set-Cookie      │   Routes → Validators →     │
└───────────────────────────┘                                                │   CSRF/Auth Middleware →    │
                                                                             │   Controllers → Mongoose    │
                                                                             └──────────────┬──────────────┘
                                                                                            │
                                                                                            ▼
                                                                             ┌─────────────────────────────┐
                                                                             │     MongoDB Atlas Cluster   │
                                                                             │   Users & Applications      │
                                                                             └─────────────────────────────┘
```

### Security Design Highlights
1. **HttpOnly Cookie JWT**: JWT tokens are stored in `HttpOnly`, `SameSite`, `Path=/` cookies so XSS scripts cannot read them from `document.cookie` or `localStorage`.
2. **Cross-Origin CSRF Protection**: `GET /api/auth/csrf-token` issues an `HttpOnly` `af_csrf` cookie and returns `{ csrfToken }` in the CORS-restricted JSON response. Axios keeps `csrfToken` in memory and sends `X-CSRF-Token` on every `POST`/`PUT`/`PATCH`/`DELETE` request, verified in constant time (`crypto.timingSafeEqual`) alongside `Origin`/`Referer` checks.
3. **Strict Ownership Enforcement**: Every application query filters by `{ _id, user: req.user._id }` (or `{ user: req.user._id }`), and payload whitelisting (`pickAllowedFields`) prevents mass-assignment or ownership tampering.

## 6. Project Folder Structure

```text
ApplyFlow/
├── client/
│   ├── public/
│   │   └── favicon.svg
│   ├── src/
│   │   ├── components/
│   │   │   ├── applications/
│   │   │   │   └── ApplicationFormModal.jsx
│   │   │   ├── common/
│   │   │   │   ├── BrandLogo.jsx
│   │   │   │   ├── ConfirmModal.jsx
│   │   │   │   ├── EmptyState.jsx
│   │   │   │   ├── ErrorState.jsx
│   │   │   │   ├── LoadingSpinner.jsx
│   │   │   │   └── StatusBadge.jsx
│   │   │   ├── layout/
│   │   │   │   └── AppLayout.jsx
│   │   │   └── routes/
│   │   │       └── RouteGuards.jsx
│   │   ├── constants/
│   │   │   └── applicationOptions.js
│   │   ├── context/
│   │   │   ├── AuthContext.jsx
│   │   │   └── ToastContext.jsx
│   │   ├── pages/
│   │   │   ├── ApplicationDetailsPage.jsx
│   │   │   ├── ApplicationsPage.jsx
│   │   │   ├── CalendarPage.jsx
│   │   │   ├── DashboardPage.jsx
│   │   │   ├── LandingPage.jsx
│   │   │   ├── LoginPage.jsx
│   │   │   ├── NotFoundPage.jsx
│   │   │   ├── ProfilePage.jsx
│   │   │   └── RegisterPage.jsx
│   │   ├── services/
│   │   │   ├── api.js
│   │   │   ├── applicationService.js
│   │   │   ├── authService.js
│   │   │   └── dashboardService.js
│   │   ├── test/
│   │   │   ├── setup.js
│   │   │   └── App.test.jsx
│   │   ├── utils/
│   │   │   └── dateUtils.js
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .env.example
│   ├── .gitignore
│   ├── index.html
│   ├── package.json
│   ├── vercel.json
│   └── vite.config.js
├── server/
│   ├── config/
│   │   └── db.js
│   ├── constants/
│   │   └── applicationConstants.js
│   ├── controllers/
│   │   ├── applicationController.js
│   │   ├── authController.js
│   │   └── dashboardController.js
│   ├── middleware/
│   │   ├── authMiddleware.js
│   │   ├── csrfMiddleware.js
│   │   ├── errorMiddleware.js
│   │   └── validateMiddleware.js
│   ├── models/
│   │   ├── Application.js
│   │   └── User.js
│   ├── routes/
│   │   ├── applicationRoutes.js
│   │   ├── authRoutes.js
│   │   └── dashboardRoutes.js
│   ├── tests/
│   │   ├── application.test.js
│   │   ├── auth.test.js
│   │   └── dashboard.test.js
│   ├── utils/
│   │   ├── AppError.js
│   │   ├── cookies.js
│   │   ├── objectHelpers.js
│   │   └── origins.js
│   ├── validators/
│   │   ├── applicationValidators.js
│   │   ├── authValidators.js
│   │   └── dashboardValidators.js
│   ├── .env.example
│   ├── .gitignore
│   ├── API.md
│   ├── app.js
│   ├── package.json
│   └── server.js
├── .gitignore
├── render.yaml
└── README.md
```

## 7. Screenshots

Add captured screenshots from your local or deployed instance under `docs/screenshots/` before final submission:

- `Landing Page` —
  <img width="1366" height="768" alt="image" src="https://github.com/user-attachments/assets/a991582d-a572-4a5d-b848-a2c7fd270305" />
  <img width="1366" height="768" alt="image" src="https://github.com/user-attachments/assets/83a340a5-cdde-494a-b5d1-7fa26f142d53" />
  <img width="1366" height="768" alt="image" src="https://github.com/user-attachments/assets/efe66371-1305-4ca0-9e72-ca8c15a0a5b3" />
  
- `Dashboard & Analytics` —
  <img width="1366" height="768" alt="image" src="https://github.com/user-attachments/assets/381430d8-35db-44db-b937-548060616218" />

- `My Applications (Desktop)` —
  <img width="1366" height="768" alt="image" src="https://github.com/user-attachments/assets/100b9837-b6dc-4a64-983d-b148f641fb08" />
  
- `Schedule Calendar` —
  <img width="1366" height="768" alt="image" src="https://github.com/user-attachments/assets/106aac0e-2159-44c5-83a7-8aa2a3c8feb6" />


## 8. Local Setup Instructions

### Prerequisites
- Node.js `v20+` (verified on `v25.1.0`)
- npm `v10+`
- A MongoDB Atlas cluster connection string

### 1. Backend Setup (`server/`)
```bash
cd server
npm install
cp .env.example .env
```
Fill in `server/.env` (see Environment Variables below), then start the backend:
```bash
npm run dev
```
The API runs on `http://localhost:5000` (`GET /api/health` returns `200 OK`).

### 2. Frontend Setup (`client/`)
```bash
cd client
npm install
cp .env.example .env
npm run dev
```
The React app runs on `http://localhost:5173`.

## 9. Environment Variable Configuration

### Backend (`server/.env`)
| Variable | Example / Description |
| --- | --- |
| `PORT` | `5000` |
| `NODE_ENV` | `development` (use `production` on Render) |
| `MONGODB_URI` | Your MongoDB Atlas connection URI |
| `JWT_SECRET` | Strong random secret used to sign JWTs |
| `CLIENT_URL` | `http://localhost:5173` (or exact Vercel URL in production; comma-separated for multiple origins) |
| `COOKIE_SAME_SITE` | `lax` for local development; `none` over HTTPS when frontend & backend use separate domains |

### Frontend (`client/.env`)
| Variable | Example / Description |
| --- | --- |
| `VITE_API_URL` | `http://localhost:5000/api` (or `https://<your-render-service>.onrender.com/api` in production) |

> Never put database credentials or `JWT_SECRET` in `client/.env`.

## 10. Backend API Documentation

Full request/response schemas and query parameters are documented in [server/API.md](server/API.md).

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Health check |
| `GET` | `/api/auth/csrf-token` | Public | Issue `af_csrf` cookie + CSRF token |
| `POST` | `/api/auth/register` | CSRF | Register user & set HttpOnly JWT cookie |
| `POST` | `/api/auth/login` | CSRF | Authenticate user & set HttpOnly JWT cookie |
| `POST` | `/api/auth/logout` | CSRF | Clear auth and CSRF cookies |
| `GET` | `/api/auth/me` | JWT Cookie | Fetch authenticated user profile |
| `PATCH` | `/api/auth/me` | JWT + CSRF | Update authenticated user's name |
| `POST` | `/api/applications` | JWT + CSRF | Create application |
| `GET` | `/api/applications` | JWT Cookie | List applications (search, filter, sort, paginate) |
| `GET` | `/api/applications/:id` | JWT Cookie | Get single application by ID |
| `PUT` | `/api/applications/:id` | JWT + CSRF | Full replacement update |
| `PATCH` | `/api/applications/:id` | JWT + CSRF | Partial update |
| `DELETE` | `/api/applications/:id` | JWT + CSRF | Delete application |
| `GET` | `/api/dashboard/stats` | JWT Cookie | User-scoped dashboard aggregations & metrics |

## 11. Testing Instructions

### Backend Integration Tests (`server/`)
Tests execute real HTTP requests against Express and MongoDB Atlas, covering Auth, CSRF, CORS, Applications CRUD, ownership isolation, search/filtering/sorting/pagination, and Dashboard aggregations:
```bash
cd server
npm test
```

### Frontend Unit & Component Tests (`client/`)
```bash
cd client
npm test
npm run lint
npm run build
```

## 12. Deployment Guide (Vercel + Render + MongoDB Atlas)

### 1. MongoDB Atlas
- Ensure Network Access allows connections from Render (or `0.0.0.0/0` if dynamic Render outbound IPs are used, with strong DB user credentials).

### 2. Backend on Render
1. Create a **Web Service** pointing to your GitHub repository (or deploy via `render.yaml`).
2. Set **Root Directory** to `server`.
3. Set **Build Command** to `npm install` and **Start Command** to `npm start`.
4. Set **Health Check Path** to `/api/health`.
5. Configure Environment Variables:
   - `NODE_ENV=production`
   - `COOKIE_SAME_SITE=none` (required for cross-site cookies between Vercel and Render over HTTPS)
   - `MONGODB_URI=<your-atlas-uri>`
   - `JWT_SECRET=<strong-random-secret>`
   - `CLIENT_URL=https://<your-project>.vercel.app` (exact origin, no trailing slash)

### 3. Frontend on Vercel
1. Import the repository in Vercel and set **Root Directory** to `client` (uses `client/vercel.json` for SPA route rewrites).
2. Framework Preset: **Vite** (`npm run build`, output directory `dist`).
3. Configure Environment Variable:
   - `VITE_API_URL=https://<your-render-service>.onrender.com/api`
4. Deploy and copy the resulting Vercel origin URL back into Render's `CLIENT_URL`.

### Deployed URLs
- **Frontend (Vercel)**: *(add live URL after deployment)*
- **Backend API (Render)**: *(add live URL after deployment)*

## 13. Assessment Log: Code0 VS Code Extension Evidence

> Record your actual **Code0** VS Code extension activities below. Keep entries strictly factual with verifiable evidence (screenshots, commit hashes, or transcripts).

| # | Activity Performed Using Code0 | Prompt / Task Given | Files Affected | Result | Verification Method |
| --- | --- | --- | --- | --- | --- |
| 1 | *Pending user execution* | | | | |
| 2 | *Pending user execution* | | | | |
| 3 | *Pending user execution* | | | | |

## 14. Future Improvements

- Email or web-push reminders for interviews and deadlines within 48 hours.
- Resume/cover-letter version tagging per application.
- CSV export/import for application history backups.
- Account password reset and email verification flows.
