# ⚙️ Startup CRM Lite — Backend API

> A RESTful API for the Startup CRM Lite application built with **Node.js + Express + MongoDB (Mongoose)**. Provides secure authentication and full lead management with JWT-based authorization.

---

## 📋 Table of Contents

- [Features](#-features)
- [Tech Stack](#-tech-stack)
- [Project Structure](#-project-structure)
- [Getting Started](#-getting-started)
- [Environment Variables](#-environment-variables)
- [Available Scripts](#-available-scripts)
- [API Reference](#-api-reference)
  - [Auth Endpoints](#auth-endpoints)
  - [Lead Endpoints](#lead-endpoints)
- [Data Models](#-data-models)
- [Middleware & Security](#-middleware--security)
- [Error Handling](#-error-handling)

---

## ✨ Features

- 🔐 **JWT Authentication** — Secure login, registration, and profile management
- 📋 **Lead CRUD** — Create, read, update, delete leads with full validation
- 📊 **Analytics Endpoints** — Dashboard KPI summary and monthly trend stats
- 🔍 **Search & Filtering** — Query leads by status, source, date range, and free-text search
- 📄 **Pagination & Sorting** — Efficient data loading with configurable page size
- 🛡️ **Security** — Helmet headers, CORS, rate limiting, bcrypt password hashing
- 🏥 **Health Check** — `/api/health` endpoint for uptime monitoring
- 🔄 **Graceful Shutdown** — Handles SIGTERM and SIGINT signals cleanly

---

## 🛠 Tech Stack

| Layer | Technology |
|---|---|
| Runtime | Node.js (ESM) |
| Framework | Express 4 |
| Database | MongoDB Atlas (Mongoose 8) |
| Authentication | JWT (jsonwebtoken) + bcryptjs |
| Validation | express-validator |
| Security | Helmet, express-rate-limit, CORS |
| Logging | Morgan |
| Dev Tool | Nodemon |

---

## 📁 Project Structure

```
backend/
├── config/
│   └── database.js          # MongoDB connection logic
├── controllers/
│   ├── authController.js    # register, login, getProfile, updateProfile
│   └── leadController.js    # getLeads, createLead, getLeadById,
│                            #   updateLead, updateLeadStatus,
│                            #   deleteLead, getLeadStats,
│                            #   getMonthlyStats, searchLeads
├── middleware/
│   ├── auth.js              # protect() — JWT token verification
│   ├── errorHandler.js      # Global Express error handler
│   └── validate.js          # express-validator wrapper middleware
├── models/
│   ├── User.js              # User schema (name, email, password hash)
│   └── Lead.js              # Lead schema (see Data Models below)
├── routes/
│   ├── authRoutes.js        # /api/auth/* routes
│   └── leadRoutes.js        # /api/leads/* routes
├── utils/                   # Utility helpers
├── .env                     # Environment variables
├── .gitignore
├── package.json
└── server.js                # App entry point & Express setup
```

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** v18+
- **MongoDB** — Local instance or MongoDB Atlas cluster

### Installation

```bash
# 1. Navigate to the backend folder
cd backend

# 2. Install dependencies
npm install

# 3. Create your environment file
# Copy the example below into a new .env file and fill in your values

# 4. Start the development server
npm run dev
```

The API will be available at **http://localhost:5000**

---

## 🔑 Environment Variables

Create a `.env` file in the `backend/` root:

```env
# MongoDB connection string (local or Atlas)
MONGODB_URI=mongodb://localhost:27017/startup-crm

# Secret key for signing JWT tokens (use a long, random string in production)
JWT_SECRET=your-super-secret-jwt-key-here

# Port for the Express server
PORT=5000

# Environment mode: development | production
NODE_ENV=development

# Frontend URL for CORS (optional, defaults to http://localhost:5173)
FRONTEND_URL=http://localhost:5173
```

> All three of `MONGODB_URI`, `JWT_SECRET`, and `PORT` are **required**. The server will exit on startup if any are missing.

---

## 📜 Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start with Nodemon (auto-restart on file changes) |
| `npm start` | Start server (production mode) |
| `npm test` | Placeholder — no tests yet |

---

## 📡 API Reference

All endpoints are prefixed with `/api`. Authentication endpoints return a JWT `token` in the response `data` object.

**Base URL:** `http://localhost:5000`

**Authorization Header (protected routes):**
```
Authorization: Bearer <your_jwt_token>
```

---

### Auth Endpoints

**Rate Limited:** 10 requests per 15 minutes per IP on all `/api/auth/` routes.

#### `POST /api/auth/register`
Register a new user account.

**Request Body:**
```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "secret123"
}
```

**Validation Rules:**
- `name` — required, min 2 characters
- `email` — required, valid email format
- `password` — required, min 6 characters

**Response `200`:**
```json
{
  "success": true,
  "data": {
    "token": "eyJhbGci...",
    "user": { "_id": "...", "name": "John Doe", "email": "john@example.com" }
  }
}
```

---

#### `POST /api/auth/login`
Authenticate and receive a JWT token.

**Request Body:**
```json
{
  "email": "john@example.com",
  "password": "secret123"
}
```

**Response `200`:**
```json
{
  "success": true,
  "data": {
    "token": "eyJhbGci...",
    "user": { "_id": "...", "name": "John Doe", "email": "john@example.com" }
  }
}
```

---

#### `GET /api/auth/profile` 🔒
Get the authenticated user's profile.

**Response `200`:**
```json
{
  "success": true,
  "data": { "_id": "...", "name": "John Doe", "email": "john@example.com" }
}
```

---

#### `PUT /api/auth/profile` 🔒
Update the user's name or password.

**Request Body:**
```json
{
  "name": "Jane Doe",
  "currentPassword": "secret123",
  "newPassword": "newSecret456"
}
```

---

### Lead Endpoints

All lead endpoints require authentication (`Authorization: Bearer <token>`).

**Rate Limited:** 100 requests per 15 minutes per IP on all `/api/` routes.

---

#### `GET /api/leads` 🔒
Get a paginated list of leads. Supports filtering, sorting, and search.

**Query Parameters:**

| Parameter | Type | Description |
|---|---|---|
| `page` | number | Page number (default: 1) |
| `limit` | number | Items per page (default: 10) |
| `status` | string | Filter by pipeline status |
| `source` | string | Filter by lead source |
| `search` | string | Full-text search (name, company, email) |
| `sortBy` | string | Field to sort by (default: createdAt) |
| `sortOrder` | string | `asc` or `desc` (default: desc) |
| `dateFrom` | string | Filter leads created from this date (YYYY-MM-DD) |
| `dateTo` | string | Filter leads created to this date (YYYY-MM-DD) |

**Response `200`:**
```json
{
  "success": true,
  "data": [ { ...lead }, { ...lead } ],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 45,
    "pages": 5
  }
}
```

---

#### `POST /api/leads` 🔒
Create a new lead.

**Request Body:**
```json
{
  "name": "Alice Smith",
  "company": "Acme Corp",
  "email": "alice@acme.com",
  "phone": "+1-555-0100",
  "status": "New",
  "source": "LinkedIn",
  "value": 5000,
  "notes": "Met at conference",
  "followUpDate": "2026-08-15"
}
```

**Validation Rules:**
- `name` — required, min 2 characters
- `company` — required
- `email` — required, valid email
- `status` — one of: `New`, `Contacted`, `Meeting Scheduled`, `Proposal Sent`, `Won`, `Lost`
- `source` — one of: `Website`, `Referral`, `LinkedIn`, `Cold Call`, `Email Campaign`, `Other`
- `value` — numeric, non-negative
- `followUpDate` — YYYY-MM-DD format (optional)

---

#### `GET /api/leads/:id` 🔒
Get a single lead by its MongoDB ID.

---

#### `PUT /api/leads/:id` 🔒
Update all fields of a lead. Uses the same validation as `POST /api/leads`.

---

#### `PATCH /api/leads/:id/status` 🔒
Quickly update only a lead's pipeline status.

**Request Body:**
```json
{ "status": "Won" }
```

---

#### `DELETE /api/leads/:id` 🔒
Permanently delete a lead. Returns `204 No Content`.

---

#### `GET /api/leads/stats/summary` 🔒
Get dashboard KPI statistics for the authenticated user.

**Response `200`:**
```json
{
  "success": true,
  "data": {
    "total": 45,
    "won": 12,
    "lost": 5,
    "active": 28,
    "totalValue": 285000,
    "wonValue": 95000,
    "byStatus": { "New": 10, "Contacted": 8, "...": "..." },
    "bySource": { "LinkedIn": 15, "Website": 12, "...": "..." }
  }
}
```

---

#### `GET /api/leads/stats/monthly` 🔒
Get monthly lead creation and closure trends for the last 6 months.

**Response `200`:**
```json
{
  "success": true,
  "data": [
    { "month": "2026-02", "created": 8, "won": 2, "lost": 1 },
    { "month": "2026-03", "created": 11, "won": 4, "lost": 0 }
  ]
}
```

---

#### `GET /api/leads/search` 🔒
Autocomplete search for leads by name, company, or email.

**Query Parameters:**

| Parameter | Type | Description |
|---|---|---|
| `q` | string | Search query |
| `limit` | number | Max results (default: 5) |

---

#### `GET /api/health`
Health check endpoint (no auth required).

**Response `200`:**
```json
{ "status": "OK", "timestamp": "2026-07-23T10:00:00.000Z" }
```

---

## 🗂 Data Models

### User

| Field | Type | Required | Notes |
|---|---|---|---|
| `name` | String | Yes | Min 2, max 50 chars |
| `email` | String | Yes | Unique, valid email |
| `password` | String | Yes | Stored as bcrypt hash |
| `createdAt` | Date | — | Auto-generated |
| `updatedAt` | Date | — | Auto-generated |

### Lead

| Field | Type | Required | Default | Notes |
|---|---|---|---|---|
| `name` | String | Yes | — | Contact full name, max 100 chars |
| `company` | String | Yes | — | Organization name |
| `email` | String | Yes | — | Valid email address |
| `phone` | String | No | `""` | Contact phone number |
| `status` | String | No | `New` | Enum: New, Contacted, Meeting Scheduled, Proposal Sent, Won, Lost |
| `source` | String | No | `Website` | Enum: Website, Referral, LinkedIn, Cold Call, Email Campaign, Other |
| `value` | Number | No | `0` | Deal monetary value, non-negative |
| `notes` | String | No | `""` | Max 1000 characters |
| `owner` | ObjectId | Yes | — | Ref to User — set automatically from JWT |
| `followUpDate` | String | No | `null` | YYYY-MM-DD format |
| `createdAt` | Date | — | — | Auto-generated timestamp |
| `updatedAt` | Date | — | — | Auto-generated timestamp |
| `age` (virtual) | Number | — | — | Days since lead was created |

**Indexes:** `{ owner, status }` compound index + `{ email }` index for performance.

---

## 🛡 Middleware & Security

| Middleware | Purpose |
|---|---|
| `helmet` | Sets secure HTTP response headers |
| `cors` | Restricts cross-origin requests to allowed origins |
| `morgan` | HTTP request logging (dev/combined modes) |
| `express-rate-limit` | Prevents brute force — 100 req/15min general, 10 req/15min auth |
| `protect` (`middleware/auth.js`) | Verifies JWT token on protected routes |
| `validate` (`middleware/validate.js`) | Runs express-validator checks and returns 422 on failure |
| `errorHandler` (`middleware/errorHandler.js`) | Catches unhandled errors and returns structured JSON response |

**CORS Allowed Origins:**
- `http://localhost:5173` (local frontend dev server)
- `https://startup-crm.vercel.app`
- `https://24691a05h4.github.io`
- Any `*.vercel.app` subdomain

---

## ❌ Error Handling

All errors return a consistent JSON structure:

```json
{
  "success": false,
  "message": "Human-readable error message",
  "errors": [ "Optional array of validation errors" ]
}
```

| HTTP Status | Meaning |
|---|---|
| `200` | Success |
| `201` | Resource created |
| `204` | Success, no content (DELETE) |
| `400` | Bad request |
| `401` | Unauthorized — invalid/missing JWT |
| `403` | Forbidden — resource belongs to another user |
| `404` | Resource not found |
| `422` | Validation error |
| `429` | Too many requests (rate limited) |
| `500` | Internal server error |

---

## 🤝 Related

- **Frontend** — Located at `../startup-crm-lite/` (React + Vite + Tailwind CSS)

---

*Built with Node.js + Express + MongoDB*
