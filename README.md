# Suvai Menu - Phase 1 + Phase 2 (ordering)

QR digital menu SaaS for Jaffna restaurants and tea shops.
Next.js 14 + TypeScript, MongoDB (local), Cloudflare R2 for images (optional), Tamil / English / Sinhala.

## Roles in Phase 1

| Role | Where | What they can do |
|---|---|---|
| Super admin (our company) | `/super` (or `admin.<domain>`) | Onboard restaurants, set plan, mark paid, extend trial, suspend, reset password, delete |
| Restaurant admin | `/admin` (or `app.<domain>`) | Add / edit / delete categories and items with photos and prices, shop colour, languages, logo, table QR codes |
| Customer | `<shop>.<domain>` | Scan QR, view menu in Tamil / English / Sinhala, search, categories, "my picks" list to show staff |

## Phase 2: ordering from the table (cash only)

1. Super admin turns **Ordering** on for a restaurant (checkbox in the restaurants table). The demo shop already has it on.
2. Each table has its own secret QR code: `<shop>.<domain>/t/<secret>`. Print them from **Admin > QR codes**. **New code** on a table makes the old printed QR stop working.
3. Customer scans, adds items, presses **Place order**, and follows the status on their phone (`/o/<id>`).
4. Staff open **Admin > Orders** (updates every 4 s, optional sound alert): Confirm or Reject, then Preparing, Ready, Served, **Cash received**.
5. Payment is cash only. Order status and payment status are separate. Today's cash total shows on the Orders page.

Prices are always taken from the database, never from the customer's phone. A table can have at most 5 open orders.

**After upgrading from Phase 1:** run `npm run seed` again (it switches ordering on for the demo shop), then print the new table QR codes. Old `?t=5` QR codes from Phase 1 are replaced by the secret ones.

## Run it on your laptop

You need Node.js 20+ and MongoDB running at `mongodb://localhost:27017`.

```bash
copy .env.example .env.local     # Windows (Mac/Linux: cp)
npm install
npm run seed      # creates super admin + a demo tea shop
npm run dev       # http://localhost:3000
```

Accounts created by the seed:

| Who | Email | Password |
|---|---|---|
| Super admin | owner@suvaimenu.lk | ChangeMe123! |
| Demo restaurant admin | demo@suvaimenu.lk | Demo12345! |

Open `http://localhost:3000/login`, sign in as super admin, onboard a restaurant, then sign in as that restaurant.

Customer menu of the demo shop: **http://demo-tea.localhost:3000** (Chrome, Edge and Firefox resolve `*.localhost` automatically).
Without subdomains you can also use `http://localhost:3000/m/demo-tea`.

Settings live in `.env.local` (created from `.env.example`; the defaults already point to your local MongoDB). Change `AUTH_SECRET` and the super admin password before going live.

> The project folder is inside OneDrive. `node_modules` has thousands of files, so pause OneDrive sync while running `npm install`, or move the project outside OneDrive.

## Publish with Cloudflare

1. Buy the domain (for example `suvaimenu.lk`) and set its nameservers to Cloudflare.
2. DNS records (proxied / orange cloud), all pointing to your server IP:
   - `A  @  <server-ip>`
   - `A  *  <server-ip>`  (wildcard: every shop gets `<shop>.suvaimenu.lk`)
3. SSL/TLS mode: **Full**. Cloudflare's free universal certificate covers `suvaimenu.lk` and `*.suvaimenu.lk`.
4. On the server set: `APP_DOMAIN=suvaimenu.lk`, `APP_SCHEME=https`, `APP_PORT=` (empty), a strong `AUTH_SECRET`, and your `MONGODB_URI`.
5. Run `npm run build && npm run start` behind Caddy / Nginx (forward the `Host` header unchanged) or a process manager such as PM2.

Addresses:

- `suvaimenu.lk` - landing page and login
- `app.suvaimenu.lk` - restaurant admin
- `admin.suvaimenu.lk` - super admin
- `<shop>.suvaimenu.lk` - customer menu (this is what the QR code opens)

Do not rename a shop's subdomain after its QR codes are printed.

### Images on Cloudflare R2

Default is local disk (`./uploads`). To use R2: create a bucket, enable public access (custom domain such as `img.suvaimenu.lk`), create an API token, then set in `.env.local`:

```
STORAGE=r2
R2_ACCOUNT_ID=...
R2_ACCESS_KEY_ID=...
R2_SECRET_ACCESS_KEY=...
R2_BUCKET=...
R2_PUBLIC_URL=https://img.suvaimenu.lk
```

## Folder map

```
app/m/[slug]        customer menu (public)
app/t/[token]       customer menu opened from a table's secret QR (can order)
app/o/[id]          customer order status page
app/admin/orders    staff live orders
app/admin           restaurant admin (menu, QR codes, settings)
app/super           super admin
app/api             REST endpoints (auth, super, admin, public, upload, files, qr)
lib/models.ts       MongoDB models: Restaurant, User, Category, Item
lib/auth.ts         login cookie (JWT), role checks, login throttle
lib/storage.ts      image resize + local / R2 storage
middleware.ts       <shop>.<domain> -> /m/<shop>
scripts/seed.ts     first-run data
```

## Security notes

- Every admin API takes the restaurant from the login session, never from the request, and every query filters by `restaurantId`.
- Passwords are hashed (bcrypt). Login is rate limited in memory (use Redis if you run several servers).
- Uploaded images are re-encoded to WebP (max 900px), so non-image files are rejected.
- Back up MongoDB (`mongodump`) regularly.

## Not built yet

Kitchen display screen, cashier module, offers and reports (Phase 3). Online payments, WhatsApp and multi-branch (Phase 4).
