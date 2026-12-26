# DENIM PRO: Factory Management System

A web-based ERP for a denim factory that brings inventory, production, sales, HR and attendance into one application.

**Stack:** React · Django REST Framework · PostgreSQL · Docker · GitHub Actions

## Features

| Module | What it covers |
|---|---|
| Dashboard | Monthly sales, margin, expenses, profit or loss, stock alerts, open orders |
| Inventory | Items, stock in/out, total, low and out-of-stock views, suppliers |
| Production and Orders | Daily production with rejects, customer orders |
| Sales | Sales entries; daily, weekly and monthly summaries; customers; expenses |
| Employees | Directory, departments, payroll, advances, performance |
| Attendance | Daily attendance, monthly summary, leaves, shifts, holidays |
| Reports | Profit and loss, stock valuation, payroll, attendance, production efficiency |

Tables support search, CSV export and printing.

## Highlights

- **Role-based access control**, enforced on the server
- **Automatic stock calculation:** `opening + stock in - stock out + (produced - rejected) - sales`
- **No negative stock:** entries that would cause it are rejected inside a database transaction
- **Session authentication** with CSRF protection and login rate limiting
- **Daily database backups** through Docker Compose

## Getting Started

**Requirement:** [Docker Desktop](https://www.docker.com/products/docker-desktop/)

```bash
git clone https://github.com/Jawad655/Factory-Management-System.git
cd Factory-Management-System
cp .env.example .env
```

Edit `.env` and set your own `SECRET_KEY`, `DB_PASSWORD` and `ADMIN_PASSWORD`, then run:

```bash
docker compose up --build
```

Open http://localhost:8000 and sign in as `admin` with your `ADMIN_PASSWORD`. The database starts empty.

## User Roles

```bash
docker compose exec web python manage.py add_user <username> <role>
```

| Role | Access |
|---|---|
| Admin, Manager | All modules, including dashboard, reports and expenses |
| HR | Employees and attendance |
| Sales | Sales, customers and orders |
| Store | Inventory and production |

## Project Structure

```
config/              Django settings and URLs
erp/                 Models, API, permissions, commands, tests
frontend/            React user interface (no build step)
.github/workflows/   CI/CD pipeline
docker-compose.yml   App, database and backup services
```

## Testing

```bash
docker compose exec web python manage.py test
```

The tests cover anonymous access, role permissions and the negative-stock rule.

## CI/CD

Every push and pull request runs the tests against PostgreSQL. On `main`, a successful run also publishes a Docker image to GitHub Container Registry.

## Backup and Restore

Daily dumps are saved in `backups/`. To restore one:

```bash
docker compose exec backup pg_restore -h db -U erp -d erp --clean /backups/<file>.dump
```

## Deployment Notes

The default setup is for local use. Before exposing it to the internet, put it behind an HTTPS reverse proxy and set `HTTPS=1`, `ALLOWED_HOSTS` and `CSRF_ORIGINS` in `.env`. Deployment to a server is manual.

## Author

**Jawad Ahmad** · [github.com/Jawad655](https://github.com/Jawad655)