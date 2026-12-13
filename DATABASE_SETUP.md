# Database Setup Guide

## Quick Setup with Supabase (Free Tier) - 15 Minutes

### Step 1: Create Supabase Project (5 min)
1. Go to https://supabase.com and sign up/login
2. Click "New Project"
3. Fill in:
   - **Name**: event-booking-system
   - **Database Password**: choose a strong, unique password (never commit it)
   - **Region**: Choose closest to you
   - **Pricing Plan**: Free
4. Click "Create new project" (takes 2-3 minutes)

### Step 2: Get Connection String (2 min)
1. Once project is ready, go to **Project Settings** (gear icon)
2. Click **Database** in left sidebar
3. Scroll to **Connection string** section
4. Select the **Connection pooling** tab (not "Direct connection")
5. Copy the URI (looks like: `postgresql://postgres.<project-ref>:[YOUR-PASSWORD]@aws-1-<region>.pooler.supabase.com:6543/postgres`)

> **Important:** the direct connection host (`db.<project-ref>.supabase.co`) is
> IPv6-only. Render (and most CI/hosting providers) cannot reach IPv6, so it
> fails with `ENETUNREACH`. Always use the pooler host for deployed backends.

### Step 3: Update Backend .env (1 min)
```bash
cd backend
```

Edit `.env` file and replace `DATABASE_URL` with the pooler connection string:
```env
DATABASE_URL="postgresql://postgres.<project-ref>:your-password@aws-1-<region>.pooler.supabase.com:6543/postgres"
```

### Step 4: Run Migrations (5 min)
```bash
# Install dependencies if not already done
npm install

# Generate Prisma Client
npx prisma generate

# Run migrations to create tables
npx prisma migrate dev --name init

# Optional: Seed some initial data
npx prisma db seed
```

### Step 5: Verify Setup (2 min)
```bash
# Start backend server
npm run start:dev

# Should see: Application is running on: http://localhost:3000
```

Test API health:
```bash
curl http://localhost:3000/api/health
```

---

## Alternative: Local PostgreSQL with Docker

If you prefer local development:

```bash
# Already have docker-compose.yml in root
cd event-booking-system
docker-compose up -d

# Then run migrations
cd backend
npx prisma migrate dev --name init
```

---

## Troubleshooting

### "Can't reach database server"
- Check Supabase project is active (green indicator)
- Verify password in connection string
- Check no typos in DATABASE_URL

### "Migration failed"
- Delete `prisma/migrations` folder
- Run `npx prisma migrate dev --name init` again

### "Connection pool timeout"
- Free tier has connection limits
- Add to connection string: `?connection_limit=5&pool_timeout=20`

---

## Production Deployment

For production deployment (Railway/Render), you'll need:
1. Set `DATABASE_URL` environment variable in deployment platform
2. Run migrations: `npx prisma migrate deploy`
3. Set `NODE_ENV=production`

Connection string format:
```
postgresql://USER:PASSWORD@HOST:PORT/DATABASE?schema=public&sslmode=require
```

**Next Step**: After database is running, proceed to run tests with `npm run test`
