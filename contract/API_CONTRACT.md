# API Contract — Personal Finance Tracker

> **This file is the single source of truth for every API endpoint.**
> Both the frontend and backend MUST conform to the schemas, paths, and conventions defined here.
> Do not deviate — if a change is needed, update this document first.

---

## Table of Contents

1. [Global Conventions](#global-conventions)
2. [Authentication](#authentication)
3. [Transactions](#transactions)
4. [Imports](#imports)
5. [Categories](#categories)
6. [Rules](#rules)
7. [Accounts](#accounts)
8. [Budgets](#budgets)
9. [Alerts](#alerts)
10. [Dashboard](#dashboard)
11. [Reports](#reports)
12. [Goals](#goals)
13. [Recurring Transactions](#recurring-transactions)
14. [Health](#health)
15. [Shared Schemas](#shared-schemas)

---

## Global Conventions

| Convention | Value |
|---|---|
| **Base path** | `/api/v1` |
| **Trailing slashes** | **No trailing slashes.** All paths end without `/`. Backend routes MUST be declared with empty-string paths (e.g. `@router.get("")`) so the canonical URL has no trailing slash. Frontend MUST NOT append trailing slashes. |
| **Auth header** | `Authorization: Bearer <token>` |
| **Token storage (frontend)** | `localStorage` key: `authToken` |
| **Token format** | JWT signed with HS256; secret read from env `JWT_SECRET` (non-empty) |
| **Frontend base-URL env var** | `VITE_API_URL` — dev value: `http://localhost:8000` |
| **Backend CORS allowed origin (dev)** | `http://localhost:5173` (Vite default port) |
| **CORS env var (backend)** | `ALLOWED_ORIGINS` — dev value: `http://localhost:5173` |
| **ID format** | UUID v4 strings for all entity IDs |
| **Money amounts** | Integer minor units (cents). Field names end with `_minor`. |
| **Pagination shape** | Wrapper: `{ items: T[], total: int, page: int, page_size: int }` |
| **Default page_size** | `20` |
| **Max page_size** | `100` — backend rejects any `page_size > 100` with `422 Unprocessable Entity` |
| **Error shape** | `{ "detail": "string" }` for all HTTP error responses |
| **Date format** | ISO 8601 date string `YYYY-MM-DD` for dates, `YYYY-MM` for months |
| **Datetime format** | ISO 8601 datetime string `YYYY-MM-DDTHH:MM:SSZ` |

### Public Endpoints (no auth required)

| Method | Path |
|---|---|
| `POST` | `/api/v1/auth/register` |
| `POST` | `/api/v1/auth/login` |
| `GET` | `/api/v1/health` |

All other endpoints require a valid `Authorization: Bearer <token>` header. Requests without a valid token receive `401 Unauthorized` with body `{ "detail": "Not authenticated" }`.

---

## Authentication

### POST `/api/v1/auth/register`

Register a new user account.

**Auth required:** No

**Request body:**

```json
{
  "email": "string (valid email, required)",
  "password": "string (min 8 chars, required)"
}
```

**Response `201 Created`:**

```json
{
  "access_token": "string (JWT)",
  "token_type": "bearer"
}
```

**Errors:**

| Status | Detail |
|---|---|
| `400` | `"Email already registered"` |
| `422` | Validation error |

---

### POST `/api/v1/auth/login`

Authenticate an existing user and receive a token.

**Auth required:** No

**Request body:**

```json
{
  "email": "string (required)",
  "password": "string (required)"
}
```

**Response `200 OK`:**

```json
{
  "access_token": "string (JWT)",
  "token_type": "bearer"
}
```

**Errors:**

| Status | Detail |
|---|---|
| `401` | `"Invalid email or password"` |
| `422` | Validation error |

---

## Transactions

### POST `/api/v1/transactions`

Create a new transaction.

**Auth required:** Yes

**Request body:**

```json
{
  "account_id": "string (UUID, required)",
  "date": "string (YYYY-MM-DD, required)",
  "amount_minor": "integer (required, positive for income, negative for expense)",
  "currency": "string (3-letter ISO 4217, required)",
  "category_id": "string (UUID, optional)",
  "merchant": "string (optional)",
  "note": "string (optional)"
}
```

**Response `201 Created`:**

```json
{
  "id": "string (UUID)",
  "account_id": "string (UUID)",
  "date": "string (YYYY-MM-DD)",
  "amount_minor": "integer",
  "currency": "string",
  "category_id": "string (UUID) | null",
  "merchant": "string | null",
  "note": "string | null",
  "created_at": "string (ISO 8601 datetime)",
  "updated_at": "string (ISO 8601 datetime)"
}
```

**Errors:**

| Status | Detail |
|---|---|
| `404` | `"Account not found"` |
| `422` | Validation error |

---

### GET `/api/v1/transactions`

List transactions with filtering and pagination.

**Auth required:** Yes

**Query parameters:**

| Param | Type | Default | Description |
|---|---|---|---|
| `page` | int | `1` | Page number (≥ 1) |
| `page_size` | int | `20` | Items per page (1–100) |
| `account_id` | UUID | — | Filter by account |
| `category_id` | UUID | — | Filter by category |
| `start_date` | YYYY-MM-DD | — | Inclusive start date |
| `end_date` | YYYY-MM-DD | — | Inclusive end date |

**Response `200 OK`:**

```json
{
  "items": [
    {
      "id": "string (UUID)",
      "account_id": "string (UUID)",
      "date": "string (YYYY-MM-DD)",
      "amount_minor": "integer",
      "currency": "string",
      "category_id": "string (UUID) | null",
      "merchant": "string | null",
      "note": "string | null",
      "created_at": "string (ISO 8601 datetime)",
      "updated_at": "string (ISO 8601 datetime)"
    }
  ],
  "total": "integer",
  "page": "integer",
  "page_size": "integer"
}
```

**Errors:**

| Status | Detail |
|---|---|
| `422` | Validation error (e.g. `page_size > 100`) |

---

## Imports

### POST `/api/v1/imports/preview`

Preview a CSV import — parse rows and detect duplicates.

**Auth required:** Yes

**Request body:**

```json
{
  "csv_data": "string (raw CSV content, required)",
  "column_mapping": {
    "date": "string (CSV column name)",
    "amount": "string (CSV column name)",
    "merchant": "string (CSV column name)",
    "note": "string (CSV column name)",
    "category": "string (CSV column name)"
  }
}
```

**Response `200 OK`:**

```json
{
  "rows": [
    {
      "date": "string (YYYY-MM-DD)",
      "amount_minor": "integer",
      "merchant": "string | null",
      "note": "string | null",
      "category": "string | null"
    }
  ],
  "duplicates": [
    {
      "row_index": "integer",
      "existing_transaction_id": "string (UUID)",
      "reason": "string"
    }
  ]
}
```

**Errors:**

| Status | Detail |
|---|---|
| `400` | `"Invalid CSV data"` |
| `422` | Validation error |

---

### POST `/api/v1/imports/commit`

Commit previewed transactions to the database.

**Auth required:** Yes

**Request body:**

```json
{
  "transactions": [
    {
      "account_id": "string (UUID, required)",
      "date": "string (YYYY-MM-DD, required)",
      "amount_minor": "integer (required)",
      "currency": "string (required)",
      "category_id": "string (UUID, optional)",
      "merchant": "string (optional)",
      "note": "string (optional)"
    }
  ]
}
```

**Response `200 OK`:**

```json
{
  "imported_count": "integer",
  "skipped_count": "integer"
}
```

**Errors:**

| Status | Detail |
|---|---|
| `422` | Validation error |

---

## Categories

### GET `/api/v1/categories`

List all categories for the authenticated user.

**Auth required:** Yes

**Response `200 OK`:**

```json
[
  {
    "id": "string (UUID)",
    "name": "string",
    "parent_id": "string (UUID) | null",
    "type": "expense | income",
    "created_at": "string (ISO 8601 datetime)"
  }
]
```

> **Note:** This endpoint returns a bare array, not a paginated wrapper, because the total number of categories is small and the frontend needs all of them for dropdowns/selectors.

---

### POST `/api/v1/categories`

Create a new category.

**Auth required:** Yes

**Request body:**

```json
{
  "name": "string (required)",
  "parent_id": "string (UUID, optional)",
  "type": "string (required, enum: 'expense' | 'income')"
}
```

**Response `201 Created`:**

```json
{
  "id": "string (UUID)",
  "name": "string",
  "parent_id": "string (UUID) | null",
  "type": "expense | income",
  "created_at": "string (ISO 8601 datetime)"
}
```

**Errors:**

| Status | Detail |
|---|---|
| `400` | `"Category name already exists"` |
| `422` | Validation error |

---

### PUT `/api/v1/categories/{id}`

Update an existing category.

**Auth required:** Yes

**Path parameters:**

| Param | Type | Description |
|---|---|---|
| `id` | UUID | Category ID |

**Request body (all fields optional):**

```json
{
  "name": "string (optional)",
  "parent_id": "string (UUID, optional)",
  "type": "string (optional, enum: 'expense' | 'income')"
}
```

**Response `200 OK`:**

```json
{
  "id": "string (UUID)",
  "name": "string",
  "parent_id": "string (UUID) | null",
  "type": "expense | income",
  "created_at": "string (ISO 8601 datetime)"
}
```

**Errors:**

| Status | Detail |
|---|---|
| `404` | `"Category not found"` |
| `422` | Validation error |

---

### DELETE `/api/v1/categories/{id}`

Delete a category.

**Auth required:** Yes

**Path parameters:**

| Param | Type | Description |
|---|---|---|
| `id` | UUID | Category ID |

**Response `204 No Content`:** _(empty body)_

**Errors:**

| Status | Detail |
|---|---|
| `404` | `"Category not found"` |

---

## Rules

### GET `/api/v1/rules`

List all auto-categorization rules for the authenticated user.

**Auth required:** Yes

**Response `200 OK`:**

```json
[
  {
    "id": "string (UUID)",
    "match_field": "merchant | description",
    "pattern": "string",
    "category_id": "string (UUID)",
    "priority": "integer",
    "created_at": "string (ISO 8601 datetime)"
  }
]
```

> **Note:** Bare array — rules are few and the frontend needs all of them.

---

### POST `/api/v1/rules`

Create a new auto-categorization rule.

**Auth required:** Yes

**Request body:**

```json
{
  "match_field": "string (required, enum: 'merchant' | 'description')",
  "pattern": "string (required)",
  "category_id": "string (UUID, required)",
  "priority": "integer (required, higher = checked first)"
}
```

**Response `201 Created`:**

```json
{
  "id": "string (UUID)",
  "match_field": "merchant | description",
  "pattern": "string",
  "category_id": "string (UUID)",
  "priority": "integer",
  "created_at": "string (ISO 8601 datetime)"
}
```

**Errors:**

| Status | Detail |
|---|---|
| `422` | Validation error |

---

### PUT `/api/v1/rules/{id}`

Update an existing rule.

**Auth required:** Yes

**Path parameters:**

| Param | Type | Description |
|---|---|---|
| `id` | UUID | Rule ID |

**Request body (all fields optional):**

```json
{
  "match_field": "string (optional, enum: 'merchant' | 'description')",
  "pattern": "string (optional)",
  "category_id": "string (UUID, optional)",
  "priority": "integer (optional)"
}
```

**Response `200 OK`:**

```json
{
  "id": "string (UUID)",
  "match_field": "merchant | description",
  "pattern": "string",
  "category_id": "string (UUID)",
  "priority": "integer",
  "created_at": "string (ISO 8601 datetime)"
}
```

**Errors:**

| Status | Detail |
|---|---|
| `404` | `"Rule not found"` |
| `422` | Validation error |

---

### DELETE `/api/v1/rules/{id}`

Delete a rule.

**Auth required:** Yes

**Path parameters:**

| Param | Type | Description |
|---|---|---|
| `id` | UUID | Rule ID |

**Response `204 No Content`:** _(empty body)_

**Errors:**

| Status | Detail |
|---|---|
| `404` | `"Rule not found"` |

---

## Accounts

### GET `/api/v1/accounts`

List all accounts for the authenticated user.

**Auth required:** Yes

**Response `200 OK`:**

```json
[
  {
    "id": "string (UUID)",
    "name": "string",
    "type": "checking | cash | credit",
    "currency": "string (3-letter ISO 4217)",
    "created_at": "string (ISO 8601 datetime)"
  }
]
```

> **Note:** Bare array — accounts are few and the frontend needs all of them for selectors.

---

### POST `/api/v1/accounts`

Create a new account.

**Auth required:** Yes

**Request body:**

```json
{
  "name": "string (required)",
  "type": "string (required, enum: 'checking' | 'cash' | 'credit')",
  "currency": "string (3-letter ISO 4217, required)"
}
```

**Response `201 Created`:**

```json
{
  "id": "string (UUID)",
  "name": "string",
  "type": "checking | cash | credit",
  "currency": "string",
  "created_at": "string (ISO 8601 datetime)"
}
```

**Errors:**

| Status | Detail |
|---|---|
| `400` | `"Account name already exists"` |
| `422` | Validation error |

---

### PATCH `/api/v1/accounts/{id}`

Partially update an account.

**Auth required:** Yes

**Path parameters:**

| Param | Type | Description |
|---|---|---|
| `id` | UUID | Account ID |

**Request body (all fields optional):**

```json
{
  "name": "string (optional)",
  "type": "string (optional, enum: 'checking' | 'cash' | 'credit')",
  "currency": "string (optional, 3-letter ISO 4217)"
}
```

**Response `200 OK`:**

```json
{
  "id": "string (UUID)",
  "name": "string",
  "type": "checking | cash | credit",
  "currency": "string",
  "created_at": "string (ISO 8601 datetime)"
}
```

**Errors:**

| Status | Detail |
|---|---|
| `404` | `"Account not found"` |
| `422` | Validation error |

---

### DELETE `/api/v1/accounts/{id}`

Delete an account.

**Auth required:** Yes

**Path parameters:**

| Param | Type | Description |
|---|---|---|
| `id` | UUID | Account ID |

**Response `204 No Content`:** _(empty body)_

**Errors:**

| Status | Detail |
|---|---|
| `404` | `"Account not found"` |

---

### GET `/api/v1/accounts/{id}/balance`

Get the computed balance for a specific account.

**Auth required:** Yes

**Path parameters:**

| Param | Type | Description |
|---|---|---|
| `id` | UUID | Account ID |

**Response `200 OK`:**

```json
{
  "balance_minor": "integer (sum of all transaction amounts in minor units)",
  "currency": "string (3-letter ISO 4217)"
}
```

**Errors:**

| Status | Detail |
|---|---|
| `404` | `"Account not found"` |

---

### GET `/api/v1/accounts/currencies`

List all distinct currencies in use across the user's accounts.

**Auth required:** Yes

**Response `200 OK`:**

```json
{
  "currencies": ["USD", "EUR"]
}
```

---

## Budgets

### GET `/api/v1/budgets`

List budgets for a given month with spending progress.

**Auth required:** Yes

**Query parameters:**

| Param | Type | Default | Description |
|---|---|---|---|
| `month` | YYYY-MM | current month | Budget month |
| `page` | int | `1` | Page number (≥ 1) |
| `page_size` | int | `20` | Items per page (1–100) |

**Response `200 OK`:**

```json
{
  "items": [
    {
      "id": "string (UUID)",
      "category_id": "string (UUID)",
      "category_name": "string",
      "month": "string (YYYY-MM)",
      "limit_minor": "integer",
      "spent_minor": "integer",
      "progress_pct": "number (0.0–100.0+)"
    }
  ],
  "total": "integer",
  "page": "integer",
  "page_size": "integer"
}
```

**Errors:**

| Status | Detail |
|---|---|
| `422` | Validation error (e.g. invalid month format, `page_size > 100`) |

---

### POST `/api/v1/budgets`

Create or update (upsert) a budget for a category and month.

**Auth required:** Yes

**Request body:**

```json
{
  "category_id": "string (UUID, required)",
  "month": "string (YYYY-MM, required)",
  "limit_minor": "integer (required, > 0)"
}
```

**Response `201 Created`:**

```json
{
  "id": "string (UUID)",
  "category_id": "string (UUID)",
  "month": "string (YYYY-MM)",
  "limit_minor": "integer",
  "created_at": "string (ISO 8601 datetime)"
}
```

> If a budget already exists for the same `category_id` + `month`, the `limit_minor` is updated (upsert behavior) and the response is still `201`.

**Errors:**

| Status | Detail |
|---|---|
| `404` | `"Category not found"` |
| `422` | Validation error |

---

## Alerts

### GET `/api/v1/alerts`

Get budget alerts for a given month (budgets where spending exceeds or nears the limit).

**Auth required:** Yes

**Query parameters:**

| Param | Type | Default | Description |
|---|---|---|---|
| `month` | YYYY-MM | current month | Alert month |

**Response `200 OK`:**

```json
[
  {
    "id": "string (UUID)",
    "budget_id": "string (UUID)",
    "category_id": "string (UUID)",
    "category_name": "string",
    "type": "warning | exceeded",
    "message": "string",
    "month": "string (YYYY-MM)",
    "limit_minor": "integer",
    "spent_minor": "integer",
    "progress_pct": "number"
  }
]
```

> **Note:** Bare array — alerts are few per month.

---

## Dashboard

### GET `/api/v1/dashboard/summary`

Get aggregated dashboard data for a given month.

**Auth required:** Yes

**Query parameters:**

| Param | Type | Default | Description |
|---|---|---|---|
| `month` | YYYY-MM | current month | Summary month |

**Response `200 OK`:**

```json
{
  "spend_by_category": [
    {
      "category_id": "string (UUID)",
      "category_name": "string",
      "total_minor": "integer"
    }
  ],
  "month_over_month": [
    {
      "month": "string (YYYY-MM)",
      "total_minor": "integer"
    }
  ]
}
```

---

## Reports

### POST `/api/v1/reports/export`

Export a monthly report in the specified format.

**Auth required:** Yes

**Request body:**

```json
{
  "month": "string (YYYY-MM, required)",
  "format": "string (required, enum: 'csv' | 'pdf')"
}
```

**Response `200 OK`:**

```json
{
  "content": "string (base64-encoded file content for pdf, raw CSV string for csv)",
  "filename": "string (e.g. 'report-2025-06.csv')"
}
```

**Errors:**

| Status | Detail |
|---|---|
| `422` | Validation error |

---

## Goals

### POST `/api/v1/goals`

Create a new savings goal.

**Auth required:** Yes

**Request body:**

```json
{
  "name": "string (required)",
  "target_minor": "integer (required, > 0)",
  "deadline": "string (YYYY-MM-DD, required)"
}
```

**Response `201 Created`:**

```json
{
  "id": "string (UUID)",
  "name": "string",
  "target_minor": "integer",
  "saved_minor": "integer (starts at 0)",
  "deadline": "string (YYYY-MM-DD)",
  "created_at": "string (ISO 8601 datetime)"
}
```

**Errors:**

| Status | Detail |
|---|---|
| `422` | Validation error |

---

### GET `/api/v1/goals`

List all goals for the authenticated user.

**Auth required:** Yes

**Response `200 OK`:**

```json
[
  {
    "id": "string (UUID)",
    "name": "string",
    "target_minor": "integer",
    "saved_minor": "integer",
    "deadline": "string (YYYY-MM-DD)",
    "created_at": "string (ISO 8601 datetime)"
  }
]
```

> **Note:** Bare array — goals are few.

---

### PATCH `/api/v1/goals/{id}`

Partially update a goal.

**Auth required:** Yes

**Path parameters:**

| Param | Type | Description |
|---|---|---|
| `id` | UUID | Goal ID |

**Request body (all fields optional):**

```json
{
  "name": "string (optional)",
  "target_minor": "integer (optional)",
  "saved_minor": "integer (optional)",
  "deadline": "string (YYYY-MM-DD, optional)"
}
```

**Response `200 OK`:**

```json
{
  "id": "string (UUID)",
  "name": "string",
  "target_minor": "integer",
  "saved_minor": "integer",
  "deadline": "string (YYYY-MM-DD)",
  "created_at": "string (ISO 8601 datetime)"
}
```

**Errors:**

| Status | Detail |
|---|---|
| `404` | `"Goal not found"` |
| `422` | Validation error |

---

### DELETE `/api/v1/goals/{id}`

Delete a goal.

**Auth required:** Yes

**Path parameters:**

| Param | Type | Description |
|---|---|---|
| `id` | UUID | Goal ID |

**Response `204 No Content`:** _(empty body)_

**Errors:**

| Status | Detail |
|---|---|
| `404` | `"Goal not found"` |

---

### GET `/api/v1/goals/{id}/progress`

Get detailed progress for a specific goal.

**Auth required:** Yes

**Path parameters:**

| Param | Type | Description |
|---|---|---|
| `id` | UUID | Goal ID |

**Response `200 OK`:**

```json
{
  "goal_id": "string (UUID)",
  "name": "string",
  "target_minor": "integer",
  "saved_minor": "integer",
  "progress_pct": "number (0.0–100.0)",
  "deadline": "string (YYYY-MM-DD)"
}
```

**Errors:**

| Status | Detail |
|---|---|
| `404` | `"Goal not found"` |

---

## Recurring Transactions

### GET `/api/v1/recurring`

List detected recurring transactions.

**Auth required:** Yes

**Response `200 OK`:**

```json
[
  {
    "id": "string (UUID)",
    "transaction_id": "string (UUID)",
    "merchant": "string",
    "amount_minor": "integer",
    "currency": "string",
    "frequency": "string (e.g. 'monthly', 'weekly')",
    "next_expected_date": "string (YYYY-MM-DD)",
    "confirmed": "boolean",
    "created_at": "string (ISO 8601 datetime)"
  }
]
```

> **Note:** Bare array — recurring items are few.

---

### POST `/api/v1/recurring/{transaction_id}/confirm`

Confirm a detected recurring transaction.

**Auth required:** Yes

**Path parameters:**

| Param | Type | Description |
|---|---|---|
| `transaction_id` | UUID | The transaction ID to confirm as recurring |

**Response `200 OK`:**

```json
{
  "id": "string (UUID)",
  "transaction_id": "string (UUID)",
  "merchant": "string",
  "amount_minor": "integer",
  "currency": "string",
  "frequency": "string",
  "next_expected_date": "string (YYYY-MM-DD)",
  "confirmed": true,
  "created_at": "string (ISO 8601 datetime)"
}
```

**Errors:**

| Status | Detail |
|---|---|
| `404` | `"Recurring transaction not found"` |

---

## Health

### GET `/api/v1/health`

Health check endpoint for load balancers and Docker.

**Auth required:** No

**Response `200 OK`:**

```json
{
  "status": "ok"
}
```

---

## Shared Schemas

### Pagination Wrapper

Used by: `GET /api/v1/transactions`, `GET /api/v1/budgets`

```json
{
  "items": "T[]",
  "total": "integer (total matching records across all pages)",
  "page": "integer (current page, 1-based)",
  "page_size": "integer (items per page, 1–100)"
}
```

### Error Response

Used by all error responses.

```json
{
  "detail": "string (human-readable error message)"
}
```

### Auth Token Response

Used by: `POST /api/v1/auth/register`, `POST /api/v1/auth/login`

```json
{
  "access_token": "string (signed JWT, HS256)",
  "token_type": "bearer"
}
```

### Endpoint Summary Table

| Method | Path | Auth | Response |
|---|---|---|---|
| `POST` | `/api/v1/auth/register` | No | `AuthTokenResponse` (201) |
| `POST` | `/api/v1/auth/login` | No | `AuthTokenResponse` (200) |
| `POST` | `/api/v1/transactions` | Yes | `Transaction` (201) |
| `GET` | `/api/v1/transactions` | Yes | `PaginatedWrapper<Transaction>` (200) |
| `POST` | `/api/v1/imports/preview` | Yes | `ImportPreview` (200) |
| `POST` | `/api/v1/imports/commit` | Yes | `ImportResult` (200) |
| `GET` | `/api/v1/categories` | Yes | `Category[]` (200) |
| `POST` | `/api/v1/categories` | Yes | `Category` (201) |
| `PUT` | `/api/v1/categories/{id}` | Yes | `Category` (200) |
| `DELETE` | `/api/v1/categories/{id}` | Yes | _(empty)_ (204) |
| `GET` | `/api/v1/rules` | Yes | `Rule[]` (200) |
| `POST` | `/api/v1/rules` | Yes | `Rule` (201) |
| `PUT` | `/api/v1/rules/{id}` | Yes | `Rule` (200) |
| `DELETE` | `/api/v1/rules/{id}` | Yes | _(empty)_ (204) |
| `GET` | `/api/v1/accounts` | Yes | `Account[]` (200) |
| `POST` | `/api/v1/accounts` | Yes | `Account` (201) |
| `PATCH` | `/api/v1/accounts/{id}` | Yes | `Account` (200) |
| `DELETE` | `/api/v1/accounts/{id}` | Yes | _(empty)_ (204) |
| `GET` | `/api/v1/accounts/{id}/balance` | Yes | `AccountBalance` (200) |
| `GET` | `/api/v1/accounts/currencies` | Yes | `CurrencyList` (200) |
| `GET` | `/api/v1/budgets` | Yes | `PaginatedWrapper<BudgetItem>` (200) |
| `POST` | `/api/v1/budgets` | Yes | `Budget` (201) |
| `GET` | `/api/v1/alerts` | Yes | `Alert[]` (200) |
| `GET` | `/api/v1/dashboard/summary` | Yes | `DashboardSummary` (200) |
| `POST` | `/api/v1/reports/export` | Yes | `ReportExport` (200) |
| `POST` | `/api/v1/goals` | Yes | `Goal` (201) |
| `GET` | `/api/v1/goals` | Yes | `Goal[]` (200) |
| `PATCH` | `/api/v1/goals/{id}` | Yes | `Goal` (200) |
| `DELETE` | `/api/v1/goals/{id}` | Yes | _(empty)_ (204) |
| `GET` | `/api/v1/goals/{id}/progress` | Yes | `GoalProgress` (200) |
| `GET` | `/api/v1/recurring` | Yes | `RecurringTransaction[]` (200) |
| `POST` | `/api/v1/recurring/{transaction_id}/confirm` | Yes | `RecurringTransaction` (200) |
| `GET` | `/api/v1/health` | No | `HealthStatus` (200) |
