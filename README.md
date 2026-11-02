# Inventory Management System

A full-stack inventory application featuring a **FastAPI** backend with **PostgreSQL** (SQLAlchemy 2.0 + Alembic) and a **React 19** frontend built with **Vite 8**, **Tailwind CSS v4**, and **Recharts**.

The system provides catalog management, stock movement logging, role-based access control (Admin / Staff), and analytics dashboards.

---

## Architecture & Features

### Backend (REST API)
* **Authentication & RBAC:** JWT authentication (OAuth2 password flow) with `admin` and `staff` roles.
* **Product Catalog:** Full CRUD with SKU uniqueness, category assignment, and low-stock threshold monitoring.
* **Supplier Management & Many-to-Many Linking:** Supplier directory with junction links (`product_suppliers`) tracking unit cost, lead time, and preferred supplier status.
* **Stock Movement Auditing:** Transactional stock adjustments (`restock`, `sale`, `adjustment`, `return`) that automatically update current stock levels and prevent negative inventory.
* **Lifecycle Seeding:** Automatically initializes baseline seed data (admin account, categories, suppliers, products, and movement logs) on first run.

### Frontend (SPA)
* **Dashboard (`/dashboard`):** Real-time inventory KPIs (Total Products, Categories, Low Stock Count, Total Inventory Value in PKR), category distribution bar chart, and urgent low-stock alerts.
* **Products (`/products`):** Catalog table with search (name/SKU), category filtering, and low-stock toggle. Admins can create, edit, and delete products; all authenticated users can log stock adjustments via a modal.
* **Reports (`/reports`):** Interactive visual analytics using Recharts:
  * Category stock distribution bar chart.
  * Stock activity timeline (daily net stock change line chart).
* *Note:* Category and supplier CRUD operations are exposed via the REST API; the frontend currently consumes them for product associations, filtering, and reporting.

---

## Tech Stack

| Layer | Technologies |
|---|---|
| **Backend** | Python 3, FastAPI, SQLAlchemy 2.0, Alembic, Pydantic v2, python-jose, bcrypt, psycopg2 |
| **Frontend** | React 19, Vite 8, React Router 7, Tailwind CSS v4 (`@tailwindcss/vite`), Recharts 3 |
| **Database** | PostgreSQL 14+ |

---

## Database Schema (6 Tables)

1. **`categories`** — Product categories (`id`, `name` unique, `description`, `created_at`).  
   *Relationship:* One-to-many with `products`.

2. **`products`** — Catalog items (`id`, `name`, `sku` unique, `description`, `price`, `quantity_in_stock`, `low_stock_threshold`, `category_id`, `created_at`, `updated_at`).  
   *Constraints & Foreign Keys:* `price >= 0`, `quantity_in_stock >= 0`, `category_id` → `categories.id` (**ON DELETE RESTRICT**).  
   *Relationships:* Many-to-one with `categories`; one-to-many with `stock_logs`; many-to-many with `suppliers` via `product_suppliers`.

3. **`suppliers`** — Vendors (`id`, `name`, `contact_name`, `email` unique, `phone`, `created_at`).  
   *Relationship:* Many-to-many with `products` via `product_suppliers`.

4. **`product_suppliers`** — Many-to-many junction table (`product_id`, `supplier_id` composite PK, `unit_cost`, `lead_time_days`, `is_preferred`).  
   *Constraints & Foreign Keys:* `unit_cost >= 0`, both foreign keys **ON DELETE CASCADE**.

5. **`users`** — Application users (`id`, `username` unique, `email` unique, `hashed_password`, `role` admin|staff, `is_active`, `created_at`).  
   *Relationship:* One-to-many with `stock_logs` (`created_by` **ON DELETE SET NULL**).

6. **`stock_logs`** — Stock movement audit trail (`id`, `product_id`, `change_type`, `quantity_change`, `quantity_after`, `note`, `created_by`, `created_at`).  
   *Constraints & Foreign Keys:* `product_id` → `products.id` (**ON DELETE CASCADE**), `change_type IN ('restock', 'sale', 'adjustment', 'return')`, `created_by` → `users.id` (**ON DELETE SET NULL**).

---

## API Endpoints

Base URL: `http://localhost:8000`. All application endpoints are prefixed with `/api`.

### Auth (`/api/auth`)

| Method | Path | Access | Description |
|---|---|---|---|
| POST | `/api/auth/register` | Public | Register new user (default role: `staff`). |
| POST | `/api/auth/login` | Public | OAuth2 password request form; returns JWT `access_token`. |
| GET | `/api/auth/me` | Authenticated | Return profile of current user. |

### Products (`/api/products`)

| Method | Path | Access | Description |
|---|---|---|---|
| GET | `/api/products/` | Public | List products (supports `search`, `category_id`, `low_stock` query filters). |
| GET | `/api/products/{id}` | Public | Retrieve single product with nested category and supplier details. |
| POST | `/api/products/` | Admin | Create product. |
| PUT | `/api/products/{id}` | Admin | Update product details. |
| DELETE | `/api/products/{id}` | Admin | Delete product (rejected if stock logs exist). |
| POST | `/api/products/{id}/suppliers` | Admin | Link supplier with cost, lead time, and preferred flag. |
| DELETE | `/api/products/{id}/suppliers/{supplier_id}` | Admin | Unlink supplier from product. |

### Categories (`/api/categories`)

| Method | Path | Access | Description |
|---|---|---|---|
| GET | `/api/categories/` | Public | List categories with calculated `product_count`. |
| POST | `/api/categories/` | Admin | Create category. |
| PUT | `/api/categories/{id}` | Admin | Update category name or description. |
| DELETE | `/api/categories/{id}` | Admin | Delete category (rejected if products are assigned). |

### Suppliers (`/api/suppliers`)

| Method | Path | Access | Description |
|---|---|---|---|
| GET | `/api/suppliers/` | Public | List all suppliers. |
| POST | `/api/suppliers/` | Admin | Create supplier. |
| PUT | `/api/suppliers/{id}` | Admin | Update supplier details. |
| DELETE | `/api/suppliers/{id}` | Admin | Delete supplier (cascades junction links). |

### Stock Logs (`/api/stock-logs`)

| Method | Path | Access | Description |
|---|---|---|---|
| GET | `/api/stock-logs/` | Public | List movement logs (supports `product_id` filter and `limit`). |
| POST | `/api/stock-logs/` | Authenticated | Record stock movement; updates product stock and timestamp. |

### System

| Method | Path | Access | Description |
|---|---|---|---|
| GET | `/health` | Public | Liveness check (returns `{"status": "ok"}`). |
| GET | `/docs` | Public | Interactive Swagger UI API documentation. |

---

## Environment Configuration

Backend configuration is loaded from `backend/.env`:

| Variable | Description | Default |
|---|---|---|
| `DATABASE_URL` | PostgreSQL connection string | `postgresql://postgres:password@localhost:5432/inventory_db` |
| `SECRET_KEY` | Secret key for JWT signing | `change-me` |
| `ALGORITHM` | JWT cryptographic algorithm | `HS256` |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | Token validity lifetime in minutes | `60` |

*Note: The frontend API client currently connects to `http://localhost:8000` by default.*

---

## Setup & Running

### Prerequisites
* Python 3.10+
* Node.js 18+ & npm
* PostgreSQL server running locally

### 1. Database Setup
Create an empty database named `inventory_db` in PostgreSQL:
```sql
CREATE DATABASE inventory_db;
```

### 2. Backend Setup
```bash
cd backend

# Create and activate virtual environment
python -m venv .venv

# Windows (PowerShell):
.\.venv\Scripts\activate
# Linux / macOS:
# source .venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Configure environment variables
copy .env.example .env     # Windows
# cp .env.example .env     # Linux / macOS
# Adjust DATABASE_URL in .env if your PostgreSQL credentials differ.

# Run migrations (MUST run before starting the server)
python -m alembic upgrade head

# Start development server
python -m uvicorn main:app --reload
```
API runs at **`http://localhost:8000`** (Swagger docs: `http://localhost:8000/docs`).

> **Note on Seeding:** On startup, the application checks if the `users` table is empty. If so, it automatically seeds default categories, suppliers, sample products, junction mappings, stock movement logs, and an admin user.

#### Default Admin Credentials:
* **Username:** `admin`
* **Password:** `admin123`

### 3. Frontend Setup
In a separate terminal:
```bash
cd frontend
npm install
npm run dev
```
Application will be available at **`http://localhost:5173`**.

---

## Project Structure

```
inventory-management-system/
├── backend/
│   ├── alembic/              # Database migration scripts and versions
│   │   └── versions/         # Migration versions (initial schema)
│   ├── routers/              # Route controllers
│   │   ├── auth.py           # Login, registration, /me
│   │   ├── categories.py     # Category CRUD & product counts
│   │   ├── products.py       # Product CRUD & supplier links
│   │   ├── stock_logs.py     # Stock movement audit logs
│   │   └── suppliers.py      # Supplier CRUD
│   ├── alembic.ini           # Alembic configuration
│   ├── auth.py               # Password hashing, JWT utils, & dependencies
│   ├── database.py           # SQLAlchemy engine & session maker
│   ├── main.py               # FastAPI app initialization, CORS, & lifespan
│   ├── models.py             # SQLAlchemy ORM declarative models
│   ├── requirements.txt      # Python dependencies
│   ├── schemas.py            # Pydantic request/response schemas
│   └── seed.py               # Initial seed data for first startup
├── frontend/
│   ├── src/
│   │   ├── api/              # API fetch client and endpoints
│   │   ├── components/       # UI components (Navbar, Tables, Forms, StatCard)
│   │   ├── pages/            # View pages (Dashboard, Products, Reports, Login)
│   │   ├── utils/            # Data formatting and aggregation helpers
│   │   ├── App.jsx           # App layout and route definitions
│   │   └── main.jsx          # Entry point
│   ├── package.json          # Node dependencies & build scripts
│   └── vite.config.js        # Vite build configuration (React & Tailwind)
└── README.md
```
