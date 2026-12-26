# DENIM PRO ERP (React + Django + PostgreSQL)

## Chalana (Docker)
1. `.env.example` ko `.env` naam se copy karein aur teeno secrets badlein.
2. `docker compose up --build`
3. http://localhost:8000 — user `admin`, password wohi jo ADMIN_PASSWORD hai.

Naya user: `docker compose exec web python manage.py add_user ali Store`

## Roles
| Role | Access |
|---|---|
| Admin, Manager | sab kuch (Dashboard, Reports, Expenses) |
| HR | Employees, Attendance |
| Sales | Sales, Customers, Orders |
| Store | Inventory, Production |

## Stock
Opening + Stock In - Stock Out + (produced - rejected) - sales. Minus mein nahi ja sakta.
Is liye production ya sale ka maal Stock In/Out mein dobara na daalein. Orders se stock nahi badalta.

## Backup aur restore
Rozana dump `backups/` mein banta hai. Is folder ki copy doosri machine par bhi rakhein.
Restore: `docker compose exec backup pg_restore -h db -U erp -d erp --clean /backups/FILE.dump`

## CI/CD
GitHub par push karne se tests chalte hain; main branch par Docker image GHCR mein publish hoti hai.
Server par deploy abhi manual hai.

## Production se pehle
HTTPS (reverse proxy) lagayein, phir `.env` mein HTTPS=1, ALLOWED_HOSTS aur CSRF_ORIGINS apne domain ke set karein.
