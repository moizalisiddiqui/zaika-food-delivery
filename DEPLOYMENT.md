# Deploying Zaika

**Recommended setup (database stays on your laptop):**

```
Phone / any laptop ──► Vercel (website) ──► ngrok tunnel (HTTPS) ──► your laptop: API + Socket.IO + database
```

- The **database lives on your laptop** in `server/data/db`. Nothing to install: the server runs its own MongoDB and saves to that folder, so data survives restarts. It's git-ignored, so it never goes to GitHub.
- **ngrok** gives your laptop a free, fixed public HTTPS address so the Vercel site can reach it from any device.
- Trade-off: **your laptop must be on, with `npm run server` and ngrok running, during the demo.**

## One-time setup

### 1. ngrok: a fixed public address for your laptop
1. Sign up at ngrok.com (free).
2. Install it: `winget install ngrok.ngrok`
3. Connect your account (copy the token from the ngrok dashboard): `ngrok config add-authtoken <YOUR_TOKEN>`
4. In the dashboard, open **Domains** and claim your free static domain, e.g. `zaika-demo.ngrok-free.app`.

### 2. Vercel: the website
1. On vercel.com, **Add New → Project**, then import the GitHub repo.
2. Set **Root Directory: `client`**.
3. Add the environment variable `VITE_API_URL` = `https://<your-ngrok-domain>/api`
   (optional: `VITE_GOOGLE_MAPS_API_KEY`)
4. Deploy. You'll get `https://<project>.vercel.app`.

> Your ngrok domain never changes, so you set this once. (If you ever change a `VITE_*` value, redeploy on Vercel.)

## Every demo
Open two terminals in the project folder:
```powershell
npm run server
```
```powershell
ngrok http 5000 --url=<your-ngrok-domain>
```
Then open `https://<project>.vercel.app` on any phone or laptop. Check that `https://<your-ngrok-domain>/api/health` shows `{"ok":true,...}`.

- **First run only:** the server downloads its MongoDB engine (~600 MB). After that it starts in seconds.
- **Reset the demo data:** stop the server, then run `npm run seed`. To start completely fresh, you can also delete `server/data`.
- **Back up your data:** copy the `server/data` folder while the server is stopped.
- **Optional, lock the API to your site:** create `server/.env` with `CLIENT_URL=https://<project>.vercel.app,http://localhost:5173`.

## Demo on the same Wi-Fi (no internet services at all)
Run `npm run dev`, find your PC's IP with `ipconfig` (e.g. 192.168.1.20), and on the phone or other laptop open `http://192.168.1.20:5173`. If it doesn't load, allow Node.js through Windows Firewall for private networks. Device GPS needs HTTPS, so riders use simulated movement here.

## Using an installed MongoDB instead (optional)
If you install MongoDB Community Server, create `server/.env` with `MONGODB_URI=mongodb://127.0.0.1:27017/food_delivery`. An empty database is filled with demo data on first start.

## Alternative: fully cloud (laptop can stay off)
This puts the database in the cloud instead: backend on Render (`render.yaml` is included) and database on MongoDB Atlas.
1. **Atlas:** create a free M0 cluster, add a database user, and allow access from `0.0.0.0/0`. Copy the connection string and add `/zaika` before the `?`.
2. **Render:** New → Blueprint, pick the repo, then set `MONGODB_URI` (the Atlas string) and `CLIENT_URL` (`*`, or your Vercel URL). `JWT_SECRET` is generated for you.
3. **Vercel:** set `VITE_API_URL=https://<service>.onrender.com/api`.
4. Render's free plan sleeps after 15 idle minutes, so open the site a couple of minutes before the demo.

## Troubleshooting
| Symptom | Fix |
|---|---|
| "Network error - is the server running?" | Check that `npm run server` and ngrok are both running, and that `VITE_API_URL` ends in `/api` (redeploy on Vercel after changing it) |
| ngrok says the endpoint is already online | Another ngrok is running; close it |
| CORS error in the browser console | Remove `CLIENT_URL` from `server/.env`, or make it match your Vercel URL exactly (no trailing slash) |
| Server fails to start with a database lock error | A previous server is still running; close it (or restart the PC) |
| Refreshing a page on Vercel gives 404 | Root Directory must be `client` |
