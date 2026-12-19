# Smart Inventory 3-Tier Application

This project contains:

- **Frontend:** Static inventory dashboard served by Nginx
- **Backend:** Node.js and Express REST API
- **Database:** MySQL 8.4 with schema initialization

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
