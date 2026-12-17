# ApplyFlow API Reference

Base URL: `http://localhost:5000/api`

All protected routes require an `HttpOnly` JWT cookie (`token`) issued on registration/login.
All state-changing routes (`POST`, `PUT`, `PATCH`, `DELETE`) require CSRF protection:
- Fetch a CSRF token via `GET /api/auth/csrf-token` (sets `HttpOnly` `af_csrf` cookie and returns `{ csrfToken }`).
- Include the `X-CSRF-Token: <csrfToken>` header and send cookies (`withCredentials: true` / `credentials: "include"`).

---

## Health

### `GET /api/health`
Returns API status.
- **200 OK**: `{ "success": true, "message": "ApplyFlow API is running!" }`

---

## Authentication (`/api/auth`)

### `GET /api/auth/csrf-token`
Issues (or reuses) the `af_csrf` HttpOnly cookie and returns `{ "success": true, "csrfToken": "..." }`.

### `POST /api/auth/register`
Creates a new user account and sets `token` and `af_csrf` HttpOnly cookies.
- **Body**: `{ "name": string (2..100), "email": string, "password": string (8..72, letter + number) }`
- **201 Created**: `{ "success": true, "message": "Account created successfully", "csrfToken": "...", "user": { "id", "name", "email", "createdAt" } }`
- **400 Bad Request**: Validation error
- **403 Forbidden**: Missing/invalid CSRF token or origin
- **409 Conflict**: Duplicate email

### `POST /api/auth/login`
Authenticates an existing user and sets `token` and `af_csrf` HttpOnly cookies.
- **Body**: `{ "email": string, "password": string }`
- **200 OK**: `{ "success": true, "message": "Logged in successfully", "csrfToken": "...", "user": { "id", "name", "email", "createdAt" } }`
- **400 Bad Request**: Validation error
- **401 Unauthorized**: Invalid email or password
- **403 Forbidden**: Missing/invalid CSRF token or origin

### `POST /api/auth/logout`
Clears `token` and `af_csrf` cookies.
- **200 OK**: `{ "success": true, "message": "Logged out successfully" }`

### `GET /api/auth/me` *(Protected)*
Returns the currently authenticated user.
- **200 OK**: `{ "success": true, "user": { "id", "name", "email", "createdAt" } }`
- **401 Unauthorized**: Missing, invalid, or expired token cookie

### `PATCH /api/auth/me` *(Protected)*
Updates the authenticated user's profile name (`name`: string, 2..100).
- **200 OK**: `{ "success": true, "message": "Profile updated successfully", "user": { "id", "name", "email", "createdAt" } }`
- **400 Bad Request**: Validation error

---

## Job Applications (`/api/applications`) *(All Protected)*

### Allowed Enum Values
- `jobType`: `"Internship"`, `"Full-time"`, `"Part-time"` (default: `"Internship"`)
- `workMode`: `"Remote"`, `"Onsite"`, `"Hybrid"` (default: `"Remote"`)
- `applicationStatus`: `"Applied"`, `"Assessment"`, `"Interview"`, `"Offer"`, `"Rejected"` (default: `"Applied"`)

### `POST /api/applications`
Creates a new job application owned by the authenticated user.
- **Body**:
  - `companyName` (required, string, 1..120)
  - `jobTitle` (required, string, 1..120)
  - `jobType` (optional enum)
  - `location` (optional string, max 120)
  - `workMode` (optional enum)
  - `applicationStatus` (optional enum)
  - `applicationDate` (optional ISO-8601 date, defaults to current timestamp)
  - `deadline` (optional nullable ISO-8601 date)
  - `interviewDate` (optional nullable ISO-8601 date)
  - `jobLink` (optional HTTP/HTTPS URL, max 500)
  - `salary` (optional string, max 100)
  - `notes` (optional string, max 5000)
- **201 Created**: `{ "success": true, "message": "Application created successfully", "application": { ... } }`

### `GET /api/applications`
Lists applications owned by the authenticated user with search, filters, sorting, and pagination.
- **Query Parameters**:
  - `search` — case-insensitive match against `companyName` or `jobTitle` (max 100 chars)
  - `status` — filter by `applicationStatus`
  - `jobType` — filter by `jobType`
  - `workMode` — filter by `workMode`
  - `sortBy` — `"applicationDate"` (default), `"deadline"`, or `"createdAt"`
  - `sortOrder` — `"desc"` (default) or `"asc"`
  - `page` — integer `1..10000` (default `1`)
  - `limit` — integer `1..50` (default `10`)
- **200 OK**:
  ```json
  {
    "success": true,
    "applications": [],
    "pagination": {
      "total": 0,
      "page": 1,
      "limit": 10,
      "totalPages": 0,
      "hasNextPage": false,
      "hasPrevPage": false
    }
  }
  ```

### `GET /api/applications/:id`
Fetches a single application owned by the authenticated user.
- **200 OK**: `{ "success": true, "application": { ... } }`
- **400 Bad Request**: Invalid MongoDB ObjectId
- **404 Not Found**: Application does not exist or belongs to another user

### `PUT /api/applications/:id`
Replaces an application owned by the authenticated user (requires `companyName` and `jobTitle`; omitted optional fields reset to defaults).
- **200 OK**: `{ "success": true, "message": "Application updated successfully", "application": { ... } }`

### `PATCH /api/applications/:id`
Partially updates only the provided fields on an application owned by the authenticated user. Cannot change `user` or internal fields.
- **200 OK**: `{ "success": true, "message": "Application updated successfully", "application": { ... } }`

### `DELETE /api/applications/:id`
Deletes an application owned by the authenticated user.
- **200 OK**: `{ "success": true, "message": "Application deleted successfully" }`

---

## Dashboard (`/api/dashboard`) *(Protected)*

### `GET /api/dashboard/stats`
Returns aggregated statistics scoped to the authenticated user.
- **Query Parameters**:
  - `tzOffset` (optional) — integer `-720..840` (client `new Date().getTimezoneOffset()`) for local date boundary comparisons (defaults to `0` UTC)
- **200 OK**:
  ```json
  {
    "success": true,
    "stats": {
      "summary": {
        "totalApplications": 0,
        "activeApplications": 0,
        "interviewsCount": 0,
        "upcomingInterviewsCount": 0,
        "offersCount": 0,
        "upcomingDeadlinesCount": 0,
        "responseRate": 0,
        "interviewRate": 0,
        "offerRate": 0
      },
      "statusBreakdown": [
        { "status": "Applied", "count": 0 }
      ],
      "jobTypeBreakdown": [
        { "jobType": "Internship", "count": 0 }
      ],
      "applicationTrend": [
        { "month": "2026-12", "count": 0 }
      ],
      "upcomingDeadlines": [],
      "upcomingInterviews": [],
      "recentApplications": []
    }
  }
  ```
