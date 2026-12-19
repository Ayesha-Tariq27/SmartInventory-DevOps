# Smart Inventory 3-Tier Application

This project contains:

- **Frontend:** Static inventory dashboard served by Nginx
- **Backend:** Node.js and Express REST API
- **Database:** MySQL 8.4 with schema initialization

## Features

- Product and category management with validation
- Supplier directory with contact details and purchase history
- Purchase receiving that atomically records the purchase, stock movement, and new stock balance
- Manual stock-in/stock-out and transaction history
- Low-stock alerts, inventory reports, CSV exports, and live dashboard analytics
- Workspace settings and shared installation profile

The supplier and purchasing API is available at `/api/suppliers` and `/api/purchases`.
Receiving stock from a purchase also writes a `stock_transactions` record so analytics
and stock reports stay in sync.

## Run with Docker Compose

1. Copy the environment example:

   ```powershell
   Copy-Item .env.example .env
   ```

2. Change `MYSQL_ROOT_PASSWORD` and `DB_PASSWORD` in `.env`.

3. Start the stack:

   ```powershell
   docker compose up --build
   ```

4. Open `http://localhost:8080`.

API health check:

```powershell
Invoke-RestMethod http://localhost:5000/health
```
