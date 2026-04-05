# FinanceOS — Finance Dashboard Backend + Frontend

A full-stack finance dashboard system with role-based access control, financial record management, and summary analytics.

---

## Table of Contents

- [Tech Stack](#tech-stack)
- [Architecture](#architecture)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [API Documentation](#api-documentation)
- [Role-Based Access Control](#role-based-access-control)
- [Database Schema](#database-schema)
- [Validation & Error Handling](#validation--error-handling)
- [Rate Limiting](#rate-limiting)
- [Testing](#testing)
- [Design Decisions & Assumptions](#design-decisions--assumptions)
- [Tradeoffs](#tradeoffs)

---

## Tech Stack

| Layer      | Technology                          |
|------------|-------------------------------------|
| Backend    | Node.js + Express 4.18              |
| Database   | PostgreSQL (via `pg` driver)        |
| Auth       | JWT (`jsonwebtoken` + `bcryptjs`)   |
| Validation | `express-validator`                 |
| Security   | `express-rate-limit`                |
| Frontend   | React 18 + Vite 5 + Recharts       |
| Testing    | Jest + Supertest                    |

---

## Architecture

```
Client (React + Vite)
     ↓
  Vite Proxy (/api/* → localhost:5000)
     ↓
Rate Limiter (express-rate-limit)
     ↓
Routes (Express)
     ↓
Auth Middleware (JWT verify)
     ↓
Role Middleware (checkRole)
     ↓
Controllers  ← only req/res handling
     ↓
Services     ← all business logic + ownership checks
     ↓
Repository   ← all DB queries (parameterized SQL)
     ↓
PostgreSQL
```

**Why this architecture?**
- **Separation of concerns**: Each layer has a single responsibility
- **Testability**: Services and repositories can be tested independently
- **Security**: Auth and role checks happen before any business logic
- **Maintainability**: Database can be swapped without touching controllers or services

---

## Project Structure

The backend uses a **modular (feature-based)** structure where all files related to a domain are grouped together, rather than grouping by file type (e.g. all controllers in one folder).

```
backend/src/
├── config/
│   ├── db.js                       # PostgreSQL connection pool
│   └── initDb.js                   # Schema creation + seed data
├── modules/
│   ├── user/
│   │   ├── user.routes.js          # User API routes
│   │   ├── user.controller.js      # Request/response handling
│   │   ├── user.service.js         # Business logic (login, RBAC)
│   │   ├── user.repository.js      # Database queries
│   │   └── user.validation.js      # Input validators
│   ├── record/
│   │   ├── record.routes.js
│   │   ├── record.controller.js
│   │   ├── record.service.js
│   │   ├── record.repository.js
│   │   └── record.validation.js
│   └── summary/
│       ├── summary.routes.js
│       ├── summary.controller.js
│       └── summary.service.js      # Aggregation queries
├── middleware/
│   ├── auth.middleware.js           # JWT verification
│   ├── role.middleware.js           # Role-based guards
│   ├── rateLimiter.middleware.js    # Rate limiting
│   └── error.middleware.js          # Validation + global error handler
├── utils/
│   ├── apiResponse.js              # Consistent response helpers
│   └── constants.js                # Enums (roles, types, categories)
├── app.js                          # Express app setup
└── server.js                       # Server entry point

backend/tests/
├── setup.js                        # Test DB setup/teardown helpers
├── auth.test.js                    # Authentication tests
├── records.test.js                 # Records CRUD + validation tests
├── summary.test.js                 # Summary endpoint tests
└── rbac.test.js                    # Role-based access control tests

frontend/src/
├── api/axios.js                    # Axios instance with JWT interceptor
├── context/AuthContext.jsx         # Auth state management
├── components/Layout.jsx           # Sidebar navigation
├── pages/
│   ├── Login.jsx                   # Login page with demo credentials
│   ├── Dashboard.jsx               # Overview stats + charts
│   ├── Records.jsx                 # Record list with CRUD modal
│   └── Users.jsx                   # Admin user management
├── index.css                       # Design system (dark theme)
└── main.jsx                        # App entry point
```

**Why modular structure?**
- Adding a new feature means adding one folder — no touching multiple directories
- All related code (routes, controller, service, repository, validation) lives together
- Each module is self-contained and can be understood independently
- Reduces merge conflicts in team environments

---

## Getting Started

### Prerequisites

- **Node.js** >= 18
- **PostgreSQL** >= 14

### 1. Clone & Install

```bash
# Backend
cd backend
npm install

# Frontend
cd ../frontend
npm install
```

### 2. Configure Environment

```bash
cd backend
cp .env.example .env
```

Edit `.env` with your database credentials:

```env
PORT=5000
DB_HOST=localhost
DB_PORT=5432
DB_NAME=finance_dashboard
DB_USER=postgres
DB_PASSWORD=your_postgres_password
JWT_SECRET=your_long_random_secret_key
JWT_EXPIRES_IN=7d
```

### 3. Create the Database

```bash
psql -U postgres -c "CREATE DATABASE finance_dashboard;"
```

### 4. Initialize Schema + Seed Data

```bash
cd backend
npm run db:init
```

This creates the tables and seeds three default users:

| Email                   | Password    | Role    |
|-------------------------|-------------|---------|
| admin@finance.com       | admin123    | Admin   |
| analyst@finance.com     | analyst123  | Analyst |
| viewer@finance.com      | viewer123   | Viewer  |

### 5. Start the Servers

```bash
# Terminal 1 — Backend
cd backend
npm run dev        # http://localhost:5000

# Terminal 2 — Frontend
cd frontend
npm run dev        # http://localhost:5173
```

### 6. Run Tests

```bash
cd backend
npm test
```

---

## API Documentation

All API responses follow a consistent format:

**Success Response:**
```json
{
  "success": true,
  "message": "Success",
  "data": { ... }
}
```

**Error Response:**
```json
{
  "success": false,
  "message": "Error description",
  "errors": [{ "field": "email", "message": "Valid email required" }]
}
```

### Base URL

```
http://localhost:5000/api
```

---

### Authentication

#### POST `/api/users/login`

Login and receive a JWT token.

- **Access**: Public
- **Rate Limit**: 10 requests per 15 minutes (per IP)

**Request Body:**
```json
{
  "email": "admin@finance.com",
  "password": "admin123"
}
```

**Success Response (200):**
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIs...",
    "user": {
      "id": 1,
      "name": "Super Admin",
      "email": "admin@finance.com",
      "role": "admin"
    }
  }
}
```

**Error Responses:**
| Status | Scenario |
|--------|----------|
| 400 | Missing or invalid email/password format |
| 401 | Wrong email or password |
| 403 | Account is deactivated |
| 429 | Too many login attempts |

**Authentication for Protected Routes:**

Include the JWT token in the `Authorization` header:
```
Authorization: Bearer eyJhbGciOiJIUzI1NiIs...
```

---

### Users

All user endpoints (except login) require authentication. User management endpoints require **Admin** role.

#### GET `/api/users/me`

Get the currently authenticated user's info.

- **Access**: All authenticated users

**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "id": 1,
    "name": "Super Admin",
    "email": "admin@finance.com",
    "role": "admin",
    "status": "active",
    "created_at": "2025-01-01T00:00:00.000Z",
    "updated_at": "2025-01-01T00:00:00.000Z"
  }
}
```

---

#### GET `/api/users`

List all users with filtering and pagination.

- **Access**: Admin only

**Query Parameters:**
| Param    | Type   | Description                    |
|----------|--------|--------------------------------|
| `page`   | number | Page number (default: 1)       |
| `limit`  | number | Results per page (default: 20) |
| `role`   | string | Filter by role: `admin`, `analyst`, `viewer` |
| `status` | string | Filter by status: `active`, `inactive` |
| `search` | string | Search by name or email (case-insensitive) |

**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "users": [
      {
        "id": 1,
        "name": "Super Admin",
        "email": "admin@finance.com",
        "role": "admin",
        "status": "active",
        "created_at": "2025-01-01T00:00:00.000Z"
      }
    ],
    "total": 3,
    "page": 1,
    "limit": 20
  }
}
```

---

#### POST `/api/users`

Create a new user.

- **Access**: Admin only

**Request Body:**
```json
{
  "name": "Jane Doe",
  "email": "jane@finance.com",
  "password": "securepass123",
  "role": "analyst",
  "status": "active"
}
```

| Field      | Type   | Required | Rules |
|------------|--------|----------|-------|
| `name`     | string | Yes      | Non-empty |
| `email`    | string | Yes      | Valid email format, unique |
| `password` | string | Yes      | Min 6 characters |
| `role`     | string | No       | `admin`, `analyst`, or `viewer` (default: `viewer`) |
| `status`   | string | No       | `active` or `inactive` (default: `active`) |

**Success Response (201):**
```json
{
  "success": true,
  "message": "User created successfully",
  "data": {
    "id": 4,
    "name": "Jane Doe",
    "email": "jane@finance.com",
    "role": "analyst",
    "status": "active",
    "created_at": "2025-01-15T10:30:00.000Z"
  }
}
```

**Error Responses:**
| Status | Scenario |
|--------|----------|
| 400 | Validation failed / email already in use |
| 403 | Non-admin attempting to create user |

---

#### GET `/api/users/:id`

Get a specific user by ID.

- **Access**: Admin only

**Success Response (200):** Returns full user object.

**Error:** `404` if user not found.

---

#### PUT `/api/users/:id`

Update a user.

- **Access**: Admin can update any user. Non-admins can only update themselves (and cannot change `role` or `status`).

**Request Body (all fields optional):**
```json
{
  "name": "Updated Name",
  "email": "newemail@finance.com",
  "password": "newpassword123",
  "role": "admin",
  "status": "inactive"
}
```

**Business Rules:**
- Non-admin users trying to update another user → `403`
- Non-admin users cannot change their own `role` or `status` (silently stripped)
- Changing email to one already in use → `400`

**Success Response (200):**
```json
{
  "success": true,
  "message": "User updated successfully",
  "data": { ... }
}
```

---

#### DELETE `/api/users/:id`

Delete a user (hard delete).

- **Access**: Admin only
- Records created by the deleted user retain `created_by = NULL` via `ON DELETE SET NULL`

**Business Rules:**
- Cannot delete your own account → `400`

**Success Response (200):**
```json
{
  "success": true,
  "message": "User deleted successfully",
  "data": null
}
```

---

### Financial Records

All record endpoints require authentication.

#### GET `/api/records`

List financial records with filtering, search, and pagination.

- **Access**: All authenticated users

**Query Parameters:**
| Param       | Type   | Description |
|-------------|--------|-------------|
| `page`      | number | Page number (default: 1) |
| `limit`     | number | Results per page (default: 20) |
| `type`      | string | Filter: `income` or `expense` |
| `category`  | string | Filter by category (e.g. `salary`, `food`) |
| `startDate` | string | Filter from date (YYYY-MM-DD) |
| `endDate`   | string | Filter to date (YYYY-MM-DD) |
| `search`    | string | Search in category and note (case-insensitive) |

**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "records": [
      {
        "id": 1,
        "amount": "50000.00",
        "type": "income",
        "category": "salary",
        "date": "2025-01-15T00:00:00.000Z",
        "note": "January salary",
        "created_by": 1,
        "creator_name": "Super Admin",
        "is_deleted": false,
        "created_at": "2025-01-15T10:00:00.000Z",
        "updated_at": "2025-01-15T10:00:00.000Z"
      }
    ],
    "total": 42,
    "page": 1,
    "limit": 20,
    "totalPages": 3
  }
}
```

---

#### GET `/api/records/:id`

Get a single record.

- **Access**: All authenticated users
- Only returns non-deleted records

**Error:** `404` if record not found or deleted.

---

#### POST `/api/records`

Create a new financial record.

- **Access**: Admin, Analyst

**Request Body:**
```json
{
  "amount": 15000,
  "type": "income",
  "category": "freelance",
  "date": "2025-02-01",
  "note": "Website project payment"
}
```

| Field      | Type   | Required | Rules |
|------------|--------|----------|-------|
| `amount`   | number | Yes      | Must be positive (> 0) |
| `type`     | string | Yes      | `income` or `expense` |
| `category` | string | Yes      | Non-empty |
| `date`     | string | Yes      | Valid ISO 8601 date (YYYY-MM-DD) |
| `note`     | string | No       | Max 500 characters |

**Available Categories:** `salary`, `freelance`, `investment`, `rental`, `food`, `transport`, `utilities`, `rent`, `healthcare`, `entertainment`, `shopping`, `education`, `other`

**Success Response (201):**
```json
{
  "success": true,
  "message": "Record created successfully",
  "data": { ... }
}
```

**Error Responses:**
| Status | Scenario |
|--------|----------|
| 400 | Validation failed (negative amount, invalid type, missing fields) |
| 403 | Viewer role attempting to create |

---

#### PUT `/api/records/:id`

Update a record.

- **Access**: Admin (any record), Analyst (own records only)

**Request Body (all fields optional):**
```json
{
  "amount": 16000,
  "note": "Updated payment amount"
}
```

**Business Rules:**
- Analysts can only update records they created → otherwise `403`
- Admins can update any record
- Negative amount → `400`

---

#### DELETE `/api/records/:id`

Soft-delete a record (sets `is_deleted = TRUE`).

- **Access**: Admin (any record), Analyst (own records only)

**Business Rules:**
- The record is not physically removed — it's marked as deleted
- Soft-deleted records no longer appear in GET queries
- Analysts can only delete their own records → otherwise `403`

**Success Response (200):**
```json
{
  "success": true,
  "message": "Record deleted successfully",
  "data": null
}
```

---

### Dashboard Summary

All summary endpoints require authentication and are accessible by all roles.

#### GET `/api/summary/overview`

Financial overview with totals.

**Query Parameters:**
| Param       | Type   | Description |
|-------------|--------|-------------|
| `startDate` | string | Filter from date |
| `endDate`   | string | Filter to date |

**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "totalIncome": 150000,
    "totalExpense": 87500,
    "netBalance": 62500,
    "totalRecords": 42,
    "incomeCount": 15,
    "expenseCount": 27
  }
}
```

---

#### GET `/api/summary/category-wise`

Totals grouped by category and type.

**Query Parameters:**
| Param       | Type   | Description |
|-------------|--------|-------------|
| `type`      | string | Filter: `income` or `expense` |
| `startDate` | string | Filter from date |
| `endDate`   | string | Filter to date |

**Success Response (200):**
```json
{
  "success": true,
  "data": [
    { "category": "salary", "type": "income", "total": 100000, "count": 2 },
    { "category": "food", "type": "expense", "total": 15000, "count": 8 }
  ]
}
```

---

#### GET `/api/summary/monthly-trend`

Monthly income and expense breakdown.

**Query Parameters:**
| Param  | Type   | Description |
|--------|--------|-------------|
| `year` | number | Year to query (default: current year) |

**Success Response (200):**
```json
{
  "success": true,
  "data": [
    { "month": "2025-01", "income": 50000, "expense": 22000, "net": 28000 },
    { "month": "2025-02", "income": 55000, "expense": 30000, "net": 25000 }
  ]
}
```

---

#### GET `/api/summary/weekly-trend`

Last 12 weeks income/expense breakdown.

**Success Response (200):**
```json
{
  "success": true,
  "data": [
    { "week": "2025-04", "weekStart": "2025-01-20", "income": 10000, "expense": 5000, "net": 5000 }
  ]
}
```

---

#### GET `/api/summary/recent-activity`

Most recent financial records.

**Query Parameters:**
| Param   | Type   | Description |
|---------|--------|-------------|
| `limit` | number | Number of records (default: 10) |

**Success Response (200):**
```json
{
  "success": true,
  "data": [
    {
      "id": 42,
      "amount": 2500,
      "type": "expense",
      "category": "food",
      "date": "2025-03-15",
      "note": "Dinner",
      "creator_name": "Jane Analyst"
    }
  ]
}
```

---

#### GET `/api/summary/top-categories`

Top categories by total amount.

**Query Parameters:**
| Param   | Type   | Description |
|---------|--------|-------------|
| `type`  | string | `income` or `expense` (default: `expense`) |
| `limit` | number | Number of categories (default: 5) |

**Success Response (200):**
```json
{
  "success": true,
  "data": [
    { "category": "rent", "total": 36000, "count": 3 },
    { "category": "food", "total": 15000, "count": 8 }
  ]
}
```

---

### Health Check

#### GET `/health`

- **Access**: Public (no auth)

```json
{ "status": "ok", "timestamp": "2025-01-15T10:30:00.000Z" }
```

---

## Role-Based Access Control

RBAC is enforced at **two levels** to ensure defense-in-depth:

1. **Route-level middleware** — `checkRole(['admin'])` rejects unauthorized roles before the controller is reached
2. **Service-level logic** — Additional ownership checks (e.g. analyst can only edit their own records)

### Permission Matrix

| Action                        | Viewer | Analyst | Admin |
|-------------------------------|--------|---------|-------|
| View dashboard / summaries    | ✅     | ✅      | ✅    |
| View records                  | ✅     | ✅      | ✅    |
| Create records                | ❌     | ✅      | ✅    |
| Edit own records              | ❌     | ✅      | ✅    |
| Edit any record               | ❌     | ❌      | ✅    |
| Delete own records            | ❌     | ✅      | ✅    |
| Delete any record             | ❌     | ❌      | ✅    |
| View user list                | ❌     | ❌      | ✅    |
| Create / manage users         | ❌     | ❌      | ✅    |

---

## Database Schema

```sql
CREATE TABLE users (
  id         SERIAL PRIMARY KEY,
  name       VARCHAR(100) NOT NULL,
  email      VARCHAR(150) UNIQUE NOT NULL,
  password   VARCHAR(255) NOT NULL,
  role       VARCHAR(20) NOT NULL DEFAULT 'viewer'
               CHECK (role IN ('admin', 'analyst', 'viewer')),
  status     VARCHAR(20) NOT NULL DEFAULT 'active'
               CHECK (status IN ('active', 'inactive')),
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE records (
  id         SERIAL PRIMARY KEY,
  amount     NUMERIC(12,2) NOT NULL,
  type       VARCHAR(20) NOT NULL
               CHECK (type IN ('income', 'expense')),
  category   VARCHAR(100) NOT NULL,
  date       DATE NOT NULL,
  note       TEXT,
  created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  is_deleted BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

---

## Validation & Error Handling

### Input Validation

All mutating endpoints use `express-validator` middleware to validate request bodies before they reach controllers:

- **Email**: Must be valid format, checked for uniqueness
- **Password**: Minimum 6 characters
- **Amount**: Must be a positive number
- **Type**: Must be `income` or `expense`
- **Date**: Must be valid ISO 8601 format
- **Note**: Optional, max 500 characters

### Error Response Format

All errors follow a consistent structure:

```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [
    { "field": "amount", "message": "Amount must be a positive number" },
    { "field": "date", "message": "Valid date required (YYYY-MM-DD)" }
  ]
}
```

### HTTP Status Codes Used

| Code | Usage |
|------|-------|
| 200  | Successful GET, PUT, DELETE |
| 201  | Successful POST (resource created) |
| 400  | Validation error, duplicate entry, invalid input |
| 401  | Missing or invalid JWT token |
| 403  | Insufficient role permissions |
| 404  | Resource not found |
| 429  | Rate limit exceeded |
| 500  | Unexpected server error |

### PostgreSQL Error Handling

The global error handler catches database-specific errors:
- **23505** (unique violation) → `400 Duplicate entry`
- **23503** (foreign key violation) → `400 Referenced resource does not exist`

---

## Rate Limiting

Rate limiting protects against abuse and brute-force attacks.

| Scope | Limit | Window | Purpose |
|-------|-------|--------|---------|
| General (`/api/*`) | 100 requests | 15 minutes | Prevent API abuse |
| Login (`/api/users/login`) | 10 requests | 15 minutes | Prevent brute-force |

When rate-limited, the API returns:
```json
{
  "success": false,
  "message": "Too many requests, please try again later."
}
```

Standard rate limit headers are included in responses:
- `RateLimit-Limit`
- `RateLimit-Remaining`
- `RateLimit-Reset`

---

## Testing

The project includes **45 integration tests** across 4 test suites:

```bash
npm test
```

| Suite | Tests | Coverage |
|-------|-------|----------|
| `auth.test.js` | 5 | Login (valid, invalid password, wrong email, missing fields, invalid format) |
| `records.test.js` | 15 | CRUD operations, validation, RBAC enforcement, filtering, pagination, soft-delete |
| `summary.test.js` | 7 | All 6 summary endpoints + authentication check |
| `rbac.test.js` | 18 | Role-based access for users, records, dashboard; unauthenticated access blocking |

Tests run against the actual database, ensuring real integration coverage including SQL queries, middleware chains, and business logic.

---

## Design Decisions & Assumptions

### 1. Modular folder structure
All files related to a feature (routes, controller, service, repository, validation) live in one folder. This improves cohesion and makes it easy to add, modify, or remove features independently.

### 2. Repository pattern
All raw SQL lives in `*.repository.js` files. Controllers and services never touch the database directly. This means the database layer can be swapped (e.g. to an ORM or different DB) without changing business logic.

### 3. Soft delete for records
Financial records are never physically deleted (`is_deleted = TRUE` instead). This preserves audit history — a standard practice in finance systems where data integrity is critical.

### 4. Hard delete for users
Users are hard-deleted. Records they created retain `created_by = NULL` via PostgreSQL's `ON DELETE SET NULL`, preserving the record data while removing the user reference.

### 5. JWT stored in localStorage
For simplicity in this assessment. The token is attached automatically via an Axios interceptor on every request.

### 6. Analyst ownership enforcement
Analysts can create, edit, and delete only their **own** records. This is enforced in the service layer (not just route middleware), providing defense-in-depth.

### 7. Inactive user login block
If a user's status is set to `inactive` by an admin, they cannot login. However, existing JWTs remain valid until they expire (a documented tradeoff — see below).

### 8. Consistent API responses
Every endpoint returns the same JSON structure (`{ success, message, data }` or `{ success, message, errors }`). This makes the API predictable and easy to consume from any frontend.

### 9. Parameterized SQL
All database queries use parameterized placeholders (`$1`, `$2`, etc.) to prevent SQL injection. Dynamic column names in UPDATE queries are validated against an allowlist.

### 10. Vite proxy for development
The frontend proxies `/api/*` requests to `localhost:5000`, eliminating CORS configuration during development.

---

## Tradeoffs

| Decision | Benefit | Tradeoff |
|----------|---------|----------|
| **JWT in localStorage** | Simple setup, works across page refreshes | Vulnerable to XSS. Production systems should use httpOnly cookies |
| **No token blacklist** | Simpler architecture, no Redis dependency | Deactivated users' existing tokens remain valid until expiry. Production fix: Redis-based token blacklist or short-lived tokens + refresh tokens |
| **Soft delete only for records** | Preserves financial audit trail | Deleted records still consume database storage. Could add a scheduled cleanup for old soft-deleted records |
| **Single database pool** | Simple config, suitable for assessment scale | No read replicas or connection pooling beyond the `pg` driver defaults. Production: use PgBouncer or similar |
| **No file upload** | Simpler API surface | No receipt or invoice attachment support. Could be added with S3/Cloudinary integration |
| **In-memory rate limiting** | Zero additional dependencies | Rate limit counters reset on server restart and don't work across multiple server instances. Production: use Redis-backed rate limiting |
| **Summary service queries DB directly** | Faster development for read-only aggregation endpoints | Breaks the repository pattern used by other modules. Acceptable because summaries are read-only aggregations, not CRUD |
| **No pagination on summary endpoints** | Simpler responses for dashboard consumption | Could be an issue with hundreds of categories. Mitigated by `LIMIT` clauses in top-categories and recent-activity |

---

## Sample API Requests (cURL)

### Login
```bash
curl -X POST http://localhost:5000/api/users/login \
  -H "Content-Type: application/json" \
  -d '{"email": "admin@finance.com", "password": "admin123"}'
```

### Create a Record
```bash
curl -X POST http://localhost:5000/api/records \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN_HERE" \
  -d '{"amount": 25000, "type": "income", "category": "freelance", "date": "2025-03-01", "note": "March project"}'
```

### Get Summary
```bash
curl http://localhost:5000/api/summary/overview \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

### Filter Records
```bash
curl "http://localhost:5000/api/records?type=expense&category=food&startDate=2025-01-01&endDate=2025-12-31&page=1&limit=10" \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

---

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start backend with hot-reload (nodemon) |
| `npm start` | Start backend (production) |
| `npm run db:init` | Create tables + seed default users |
| `npm test` | Run all integration tests |
