# Zaika: Food Delivery Management & Real-Time Order Tracking System

A full-stack food delivery prototype for a Software Construction & Development course. It connects **customers**, **restaurant managers** and **delivery riders**. Built with React (Vite, Tailwind), Node/Express, MongoDB (Mongoose) and Socket.IO. Payments are **simulated**: no real money moves and no card data is collected.

## Features
- **Customer:** register/login (JWT), browse, search (restaurant, cuisine or dish), filter and sort restaurants, menus, a one-restaurant cart (asks before replacing it), checkout, COD or simulated online payment (success/fail/cancel), live order tracking (timeline, rider info, map), cancel while pending, profile and saved addresses, password change, order history with reorder, notifications.
- **Restaurant manager:** dashboard (today's stats, 7-day revenue chart and popular items, all from stored orders), live incoming orders, confirm / reject with reason / preparing / ready, menu CRUD with availability toggle (customers' pages update live), store settings including open/closed.
- **Rider:** online/offline, automatic assignment, accept, pickup, on the way, delivered, Google Maps navigation links, location reporting (device GPS or simulated movement), stats, simulated earnings, history, vehicle profile.
- **Order state machine** (`server/src/services/orderService.js`): `pending → confirmed → preparing → ready_for_pickup → rider_assigned → picked_up → on_the_way → delivered`, plus `rejected` (before preparing) and `cancelled` (customer, only while pending). Each role may set only its own statuses. Updates are atomic, so a duplicate or concurrent change gets 409. Every order keeps a full status history.
- **Rider assignment:** when an order is ready, the server picks the nearest online rider who has no active delivery. If no rider is free, the order waits and is assigned when a rider goes online or finishes a delivery.
- **Security:** bcrypt hashes, JWT, role and ownership checks on every route, server-side price/total calculation (client totals are ignored), Zod input validation, Helmet, CORS, rate limiting, idempotency keys against double orders, authenticated Socket.IO with access-checked order rooms.

## Download and run (no setup)
Get the latest package from the repository's **Releases** page:
- **Zaika-Demo-Windows-x64.zip:** unzip it and double-click `start-windows.bat`. Nothing to install, and it works offline.
- **Zaika-Demo-macOS-Linux.zip:** needs Node.js 20+. Unzip it, then right-click `start-mac-linux.command` and choose Open (on Linux: `bash start-mac-linux.command`).

The website, API and database all run on that laptop at http://localhost:8080. **Phones and other laptops on the same Wi-Fi** open the address the window prints (e.g. `http://192.168.1.20:8080`); nothing is installed on them. Full instructions are in `README.txt` inside the zip. To build the packages yourself, run `npm run release` (needs Python 3); they're written to `release-build/`.

## Quick start (development)
Prerequisite: Node 20+. No MongoDB install is needed. Without `MONGODB_URI`, the server runs its own local MongoDB that saves to `server/data/db`, so data survives restarts. An empty database is filled with demo data automatically. The first run downloads the MongoDB engine (~600 MB, one time).

```powershell
npm run install:all
npm run dev
```
Frontend: http://localhost:5173 · API: http://localhost:5000/api

To use an installed MongoDB or Atlas instead, set `MONGODB_URI` in `server/.env` (copy `server/.env.example`).

| Script | What it does |
|---|---|
| `npm run dev` | Server and client together |
| `npm run server` | Server only (for the Vercel + ngrok setup) |
| `npm run seed` | Resets the demo data (stop the server first) |
| `npm test` | Server API/integration tests and client unit tests |
| `npm run build` | Production build of the client |

### Environment
`server/.env`: `MONGODB_URI` and `JWT_SECRET` (both required in production), `PORT=5000`, `CLIENT_URL` (comma-separated allowed origins; empty = all), `PAYMENT_MODE=simulation`
`client/.env` (all optional): `VITE_API_URL`, `VITE_SOCKET_URL`, `VITE_GOOGLE_MAPS_API_KEY`

## Deployment
See **[DEPLOYMENT.md](DEPLOYMENT.md)**. Recommended: the website on Vercel, and the API and database on your laptop, reached through an ngrok tunnel. A fully-cloud option (Render + Atlas) is also included. To demo on the same Wi-Fi, open `http://<your-PC-IP>:5173` on any device while `npm run dev` runs.

## Demo accounts (password `Demo@1234`, demo only)
| Role | Email |
|---|---|
| Customer | customer@demo.com |
| Restaurant manager | restaurant@demo.com (Lahori Karahi House); restaurant2-5@demo.com for the others |
| Rider | rider@demo.com (online); rider2@demo.com and rider3@demo.com (offline) |

The seed data has 5 Lahore restaurants with 8 items each, PKR prices and sample orders in several states. The login page has one-click demo buttons.

**Demo script:** open three browser profiles (customer, restaurant, rider). Customer places an order → restaurant sees it instantly → confirm, preparing, ready → rider@demo.com is assigned automatically → rider accepts, picks up, starts delivery → the customer's tracking page moves the rider marker live → delivered.

## Architecture
```
client/ (React)  --REST (axios)-->  server/ Express routes -> services -> Mongoose models -> MongoDB
        <--------- Socket.IO (JWT auth; rooms user:<id>, restaurant:<id>, order:<id>) ---------
```
- `server/src`: `app.js`, `server.js`, `config/`, `models/` (User, Restaurant, MenuItem, Order with item snapshots, Payment, RiderLocation, Notification), `middleware/auth.js` (auth, roles, validation, errors), `services/orderService.js` (state machine, assignment, notifications), `routes/`, `sockets/`, `seed.js`
- `client/src`: `context/` (auth, cart, toast), `services/` (api, socket), `hooks/` (useFetch, useSocketEvent, useOrderRoom), `components/`, `pages/` (customer, `restaurant/`, `rider/`)

### API overview
| Area | Endpoints |
|---|---|
| Auth | `POST /auth/register`, `POST /auth/login`, `GET /auth/me`, `POST /auth/logout` |
| Profile | `GET/PUT /profile`, `PUT /profile/password` |
| Public | `GET /restaurants?q&cuisine&minRating&sort=popular\|rating\|time\|fee`, `/restaurants/cuisines`, `/restaurants/dishes/popular`, `/restaurants/:id`, `/restaurants/:id/menu` |
| Customer | `POST /orders`, `GET /orders`, `GET /orders/:id`, `POST /orders/:id/cancel`, `POST /payments` `{orderId, outcome}`, `GET /payments/:orderId` |
| Restaurant | `GET /restaurant/dashboard`, `GET /restaurant/orders?view=active\|history`, `GET /restaurant/orders/:id`, `PATCH /restaurant/orders/:id/status`, `GET/POST /restaurant/menu`, `PUT/DELETE /restaurant/menu/:id`, `GET/PUT /restaurant/profile` |
| Rider | `GET /rider/dashboard`, `GET /rider/assignments`, `PATCH /rider/availability`, `POST /rider/assignments/:id/accept`, `PATCH /rider/orders/:id/status`, `POST /rider/location`, `GET /rider/history` |
| Notifications | `GET /notifications`, `PATCH /notifications/:id/read`, `PATCH /notifications/read-all` |

Errors come back as `{ "error": "message" }` with codes 400, 401, 403, 404 or 409.

### Socket.IO events
Server to client: `order:new` (restaurant room), `order:updated` (order, customer, restaurant and rider rooms), `order:assigned` (rider), `rider:location` (order room only), `notification` (user), `menu:updated` (public, ids only). Client to server: `order:join` / `order:leave`; the server checks ownership before joining. Clients refetch over REST on every event and after a reconnect, so a dropped socket loses nothing. While the socket is down, screens also refresh over REST every 10 seconds.

### Maps
With no key, the app shows a **simulated map**: restaurant, customer and rider markers that move with live rider updates, plus distance and ETA. To embed Google Maps, set `VITE_GOOGLE_MAPS_API_KEY` to a key with the *Maps Embed API* enabled. "Navigate" links open Google Maps directions and need no key.

### Pricing
Subtotal + 5% tax + delivery fee − discount (10% off subtotals of Rs. 2,500 or more, capped at Rs. 500). The server always computes this (`server/src/utils/pricing.js`). Online orders must be paid before the restaurant can confirm them. COD is marked paid on delivery. Paid orders that get rejected are marked refunded.

## Testing
`npm test` runs:
- **Server (14 tests, Vitest + Supertest, in-memory MongoDB):** registration (role injection ignored, duplicate email, weak password), login failures, missing token (401), wrong role (403), search and sort, server-side totals despite tampered prices, idempotent double submission, unavailable items, cross-restaurant and cross-rider access, invalid transitions, the full lifecycle with auto-assignment and accept-before-pickup, rider location, COD settlement and notifications, the no-rider-available queue then later assignment, simulated payment fail/success/double-pay, the payment gate on confirmation, late cancellation, and dashboard metrics.
- **Client (2 tests):** pricing calculation.

Last run: **server 14/14 passed, client 2/2 passed, production build succeeded.** A manual end-to-end check in the browser also passed: customer UI order → API-driven restaurant and rider steps → the customer's tracking page updated live with the rider marker and notifications. The rider and restaurant dashboards were also checked.

## Limitations
- Prototype security: the JWT lives in localStorage, there is no refresh token, email verification or password reset, and the rate limits are basic.
- Payment is a simulated gateway. Rider earnings are simulated (80% of the delivery fee).
- Assignment is greedy nearest-rider and does not guarantee fairness under heavy concurrency. Riders cannot decline an assignment.
- Images are URLs, not file uploads. The customer's location is simulated near the restaurant unless coordinates are supplied.
- No admin role. Ratings are static seed values.

## Future enhancements
Real payment gateway (e.g. Stripe or JazzCash sandbox), image uploads, reviews and ratings, an admin panel, rider decline/reassign with timeouts, push notifications, Docker deployment.
