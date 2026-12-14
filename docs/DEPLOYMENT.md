# Deploying SYN6 Electronics

This is a checklist for putting the store online. None of it has been done yet: the project currently runs only on a local machine.

## 1. Database: PostgreSQL

Production refuses to start on SQLite.

```bash
sudo -u postgres createuser syn6 -P
sudo -u postgres createdb syn6 -O syn6
```

Then set the connection string in `backend/.env`:

```
DATABASE_URL=postgresql+psycopg://syn6:<password>@localhost:5432/syn6
```

Then run `alembic upgrade head` and `python -m app.seed`.

- **Sample products.** The seed adds sample products marked `is_sample`. Edit or delete them in the admin panel before launch. `python -m app.seed --reset` removes them, and only works outside production.
- **Backups.** Take a nightly `pg_dump -Fc syn6 > syn6-$(date +%F).dump` and copy it off the server, along with the `backend/media/` folder. Test a restore at least once.

## 2. Backend environment (`backend/.env`)

| Variable | Production value |
| --- | --- |
| `APP_ENV` | `production`. This turns off the API docs and enforces the checks below. |
| `JWT_SECRET` | 48 or more random characters. The API won't start without it. |
| `COOKIE_SECURE` | `true` (requires HTTPS) |
| `CORS_ORIGINS`, `FRONTEND_URL` | `https://yourdomain.in` |
| `RAZORPAY_*` | Test keys first. Switch to live keys only after a full test-mode run. |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Used once by the seed. Afterwards remove `ADMIN_PASSWORD` from the file and change the password from the admin account. |

Keep `.env` out of git (it's in `.gitignore`), readable only by the service user (`chmod 600`).

Run the API with several workers behind the proxy:

```bash
uvicorn app.main:app --host 127.0.0.1 --port 8000 --workers 2 --proxy-headers --forwarded-allow-ips=127.0.0.1
```

The built-in rate limiter counts per process. With more than one worker, also rate-limit `/api/v1/auth/` and `/api/v1/checkout/` in nginx, or move the limiter to Redis.

## 3. Frontend

```bash
cd frontend && npm ci && npm run build      # outputs frontend/dist
```

## 4. nginx + HTTPS

```nginx
server {
    server_name yourdomain.in;
    root /srv/syn6/frontend/dist;
    client_max_body_size 6m;

    location /api/   { proxy_pass http://127.0.0.1:8000; proxy_set_header Host $host; proxy_set_header X-Forwarded-Proto $scheme; proxy_set_header X-Forwarded-For $remote_addr; }
    location /media/ { alias /srv/syn6/backend/media/; add_header X-Content-Type-Options nosniff; expires 30d; }
    location = /sitemap.xml { proxy_pass http://127.0.0.1:8000/api/v1/sitemap.xml; }
    location = /robots.txt  { proxy_pass http://127.0.0.1:8000/api/v1/robots.txt; }
    location /assets/ { expires 1y; add_header Cache-Control "public, immutable"; }
    location / { try_files $uri /index.html; }   # client-side routes
}
```

Get a certificate with `certbot --nginx -d yourdomain.in`, then redirect HTTP to HTTPS. Add HSTS once HTTPS works everywhere.

## 5. Razorpay go-live

1. Complete Razorpay KYC and website verification. Razorpay checks that the policy, contact and terms pages are live and accurate.
2. Run a full test-mode order on the deployed site, covering a successful payment, a failed payment and a closed payment window.
3. Add the webhook `https://yourdomain.in/api/v1/payments/razorpay/webhook` for `payment.captured` and `payment.failed`, and set `RAZORPAY_WEBHOOK_SECRET`.
4. Swap in the live keys, restart the API, and place one small real order. Refund it from the Razorpay dashboard, then mark it refunded in the admin panel.

## 6. Email

Password resets currently go to the API log, which is development only. Before launch:

- Connect a transactional email provider (for example Amazon SES, Postmark or Zoho ZeptoMail) in `app/routers/auth.py`, where `forgot_password` logs the link.
- Send order confirmation and shipping emails from `mark_order_paid` and the shipping endpoint.
- Set SPF, DKIM and DMARC for the domain.

## 7. Before launch

- Replace the sample catalogue with real products: verified specs, your own photos and the manufacturers' datasheets.
- Set your business name, address, GSTIN, phone and support email in Admin → Settings, and in `frontend/src/config/store.ts`.
- Have a lawyer review the shipping, returns, privacy and terms pages. The current text is a draft, and the pages say so.
- Confirm the GST rates and HSN codes with an accountant.
- Check that HTTPS, `COOKIE_SECURE=true` and `APP_ENV=production` are set and that `/api/docs` returns 404.
- Set up uptime monitoring and error logging, and do a backup-restore drill.
