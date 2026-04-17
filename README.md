# Inventory Management System

Full-stack academic inventory application: a **FastAPI** backend with **PostgreSQL** (SQLAlchemy + Alembic) and a **React (Vite)** frontend with Tailwind CSS. It supports product catalog management, categories, suppliers, many-to-many product–supplier links, stock movement logs, and role-based (admin / staff) access.

---

## Database schema (6 tables)

1. **`categories`** — Product categories (`id`, `name` unique, `description`, `created_at`).  
   **Relationship:** one-to-many with **`products`**.

2. **`products`** — Catalog items (`name`, `sku` unique, `price`, `quantity_in_stock`, `low_stock_threshold`, `category_id` → `categories` **ON DELETE RESTRICT**, timestamps).  
   **Relationships:** many-to-one **`categories`**; one-to-many **`stock_logs`**; many-to-many with **`suppliers`** through **`product_suppliers`**.

3. **`suppliers`** — Vendors (`name`, `contact_name`, `email` unique, `phone`, `created_at`).  
   **Relationship:** many-to-many with **`products`** via **`product_suppliers`**.

4. **`product_suppliers`** — **Junction table** for the many-to-many link (`product_id`, `supplier_id` composite PK, `unit_cost`, `lead_time_days`, `is_preferred`). Both FKs **ON DELETE CASCADE**.  
   **Relationship:** links **`products`** ↔ **`suppliers`**.

5. **`users`** — App users (`username`, `email`, `hashed_password`, `role` admin|staff, `is_active`, `created_at`).  
   **Relationship:** one-to-many with **`stock_logs`** (`created_by` **ON DELETE SET NULL**).

6. **`stock_logs`** — Stock movements (`product_id` **ON DELETE CASCADE**, `change_type`, `quantity_change`, `quantity_after`, `note`, `created_by` → `users`, `created_at`).  
   **Relationships:** many-to-one **`products`** and optional **`users`**.

---

## API endpoints

Base URL (local): `http://localhost:8000`. All paths below are prefixed with **`/api`** from `main.py`.

### Auth (`/api/auth`)

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/auth/register` | Register user (default role staff); returns user without password. |
| POST | `/api/auth/login` | OAuth2 password form; returns JWT `access_token`. |
| GET | `/api/auth/me` | Current user (Bearer token). |

### Categories (`/api/categories`)

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/categories/` | List categories with `product_count` per row. |
| POST | `/api/categories/` | Create category (admin). |
| PUT | `/api/categories/{id}` | Update category (admin). |
| DELETE | `/api/categories/{id}` | Delete if no products (admin). |

### Suppliers (`/api/suppliers`)

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/suppliers/` | List suppliers. |
| POST | `/api/suppliers/` | Create supplier (admin). |
| PUT | `/api/suppliers/{id}` | Update supplier (admin). |
| DELETE | `/api/suppliers/{id}` | Delete supplier (admin); junction rows cascade. |

### Products (`/api/products`)

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/products/` | List products (optional `search`, `category_id`, `low_stock`); nested category + supplier links. |
| GET | `/api/products/{id}` | Single product with nesting. |
| POST | `/api/products/` | Create product (admin). |
| PUT | `/api/products/{id}` | Update product (admin). |
| DELETE | `/api/products/{id}` | Delete if no stock logs (admin). |
| POST | `/api/products/{id}/suppliers` | Link supplier via `product_suppliers` (admin). |
| DELETE | `/api/products/{id}/suppliers/{supplier_id}` | Unlink (admin). |

### Stock logs (`/api/stock-logs`)

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/stock-logs/` | List logs (`product_id`, `limit` query params). |
| POST | `/api/stock-logs/` | Create log; updates product quantity and `updated_at` (authenticated). |

### Health

| Method | Path | Description |
|--------|------|-------------|
| GET | `/health` | Liveness check (no `/api` prefix). |

Interactive docs: **`http://localhost:8000/docs`**.

---

## Setup

### 1. PostgreSQL

Create a database named **`inventory_db`** (e.g. in pgAdmin or `CREATE DATABASE inventory_db;`).

### 2. Backend

```bash
cd backend
copy .env.example .env
```
(On Linux/macOS: `cp .env.example .env`.)

Edit **`.env`**: set `DATABASE_URL` (user, password, host, port, database), `SECRET_KEY`, `ALGORITHM`, `ACCESS_TOKEN_EXPIRE_MINUTES`.

```bash
python -m venv .venv
.\.venv\Scripts\activate          # Windows PowerShell
pip install -r requirements.txt
python -m alembic upgrade head
python -m uvicorn main:app --reload
```

API: **`http://127.0.0.1:8000`**.

### 3. Frontend

```bash
cd frontend
npm install
npm run dev
```

App: **`http://localhost:5173`** (Vite dev server; CORS allows this origin).

### Default credentials (seed)

If the database was empty on first startup, seed data creates an admin user:

- **Username:** `admin`  
- **Password:** `admin123`  

(Re-login after backend changes so JWT includes `role`.)

---

## Project layout (abbrev.)

- `backend/` — FastAPI app, SQLAlchemy models, Alembic migrations, `requirements.txt`, `.env`.
- `frontend/` — Vite + React, Tailwind, `src/api`, `src/pages`, `src/components`.
