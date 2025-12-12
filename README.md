# Acorn Globus — Court Booking Platform (Next.js + Tailwind demo)

This is a demo full-stack Next.js (pages) project that implements:
- Multi-resource booking (court + equipment + coach)
- Dynamic pricing driven by configurable rules
- Simple admin panel to manage courts, equipment, coaches and pricing rules
- Seed data included

**Important:** This demo uses a file-based JSON "DB" `data/db.json` for ease of local testing and quick deployment demonstration. For production you should replace this with a real database (Postgres / MongoDB) and move business logic into transactional DB operations.

## What you get
- Frontend pages: Home / Booking / Admin
- API endpoints: `/api/courts`, `/api/coaches`, `/api/equipment`, `/api/bookings`, `/api/pricing-rules`
- Pricing engine & availability checks implemented in `/lib/*`

## How to run locally
1. Install dependencies
```bash
npm install
```
2. Run dev server
```bash
npm run dev
```
3. Open http://localhost:3000

## Deploy to Vercel
1. Push this repository to GitHub.
2. In Vercel dashboard click "New Project" → Import Git Repository.
3. Use default settings (Build: `npm run build`, Output Directory: `.next`) and deploy.
4. **Note:** File-based JSON persistence works for demo only. For concurrent, production-grade deployment use a hosted DB (PlanetScale, Supabase, MongoDB Atlas). Update `lib/db.ts` to use real DB.

## Files of interest
- `data/db.json` — seed data and runtime storage (demo only)
- `pages/index.js` — booking UI
- `pages/admin.js` — admin dashboard
- `pages/api/*` — backend logic + pricing & availability

## Assumptions / Limitations
- Single-file JSON storage — not safe for high concurrency.
- No authentication — simplified flow for assignment.
- To demonstrate "atomic booking", backend checks all resources and writes booking in one step.

If you want, I can help you:
- Convert this demo to use PostgreSQL + Prisma or MongoDB + Mongoose.
- Deploy it to Vercel and configure a hosted DB (I can provide step-by-step commands).

