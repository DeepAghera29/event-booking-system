# Deployment Guide

This guide covers deploying the Event Ticket Booking System to production.

## Architecture

- **Backend**: Render (NestJS + PostgreSQL)
- **Frontend**: Vercel (React + Vite)
- **Database**: Supabase PostgreSQL (via Supavisor pooler)

---

## Current Production Setup (Render + Vercel)

| Service | URL |
| --- | --- |
| Frontend | https://event-booking-system-beta-peach.vercel.app |
| Backend | https://event-booking-system-yno4.onrender.com/api |
| Health check | https://event-booking-system-yno4.onrender.com/api/health |

### Render backend environment variables

Set these in **Render → your service → Environment**:

```env
DATABASE_URL=postgresql://postgres.<project-ref>:<password>@aws-1-<region>.pooler.supabase.com:6543/postgres
JWT_SECRET=<long-random-production-secret>
JWT_EXPIRATION=7d
NODE_ENV=production
CORS_ORIGIN=https://event-booking-system-beta-peach.vercel.app
```

> **Do not use the direct Supabase host** (`db.<project-ref>.supabase.co`).
> Supabase direct connections are **IPv6-only**; Render has no outbound IPv6 and
> every query fails with `ENETUNREACH ...:5432`. Use the **Connection pooling**
> URI from Supabase (host `aws-*.pooler.supabase.com`, port `6543`).

Render build/start commands:

- **Build**: `npm install && npx prisma generate && npm run build`
- **Start**: `npm run start:prod`
- **Health check path**: `/api/health`

### Vercel frontend environment variables

Set in **Vercel → Project → Settings → Environment Variables** (Production,
Preview and Development):

```env
VITE_API_URL=https://event-booking-system-yno4.onrender.com/api
```

`frontend/vercel.json` contains the SPA rewrite so deep links such as
`/events/<id>`, `/my-bookings` and `/analytics` keep working after a refresh.

---

## Backend Deployment (Railway)

### Prerequisites
- Railway account: https://railway.app
- GitHub repository connected

### Step 1: Create New Project
1. Go to https://railway.app
2. Click "New Project"
3. Select "Deploy from GitHub repo"
4. Choose `event-booking-system` repository

### Step 2: Configure Backend Service
1. Railway will auto-detect NestJS
2. Set **Root Directory**: `backend`
3. Add environment variables:

```env
DATABASE_URL=postgresql://postgres:PASSWORD@db.xxx.supabase.co:5432/postgres?sslmode=require
JWT_SECRET=your-super-secret-production-jwt-key-min-32-chars
JWT_EXPIRATION=7d
NODE_ENV=production
PORT=3000
CORS_ORIGIN=https://your-frontend.vercel.app
```

### Step 3: Run Migrations
After first deployment:
```bash
# In Railway's terminal or via CLI
npx prisma migrate deploy
```

### Step 4: Get Backend URL
- Railway will provide a URL like: `https://your-app.railway.app`
- Save this for frontend configuration

---

## Frontend Deployment (Vercel)

### Prerequisites
- Vercel account: https://vercel.com
- GitHub repository connected

### Step 1: Import Project
1. Go to https://vercel.com
2. Click "Add New" → "Project"
3. Import `event-booking-system` repository
4. Set **Root Directory**: `frontend`
5. **Framework Preset**: Vite

### Step 2: Configure Environment Variables
Add in Vercel dashboard:

```env
VITE_API_URL=https://your-backend.railway.app/api
```

### Step 3: Deploy
- Vercel will auto-deploy on git push
- Get URL: `https://your-frontend.vercel.app`

### Step 4: Update Backend CORS
Update `CORS_ORIGIN` in Railway to match your Vercel URL

---

## Alternative: Render Deployment

### Backend on Render
1. Create new **Web Service**
2. Connect GitHub repo
3. Set:
   - **Root Directory**: `backend`
   - **Build Command**: `npm install && npx prisma generate && npm run build`
   - **Start Command**: `npm run start:prod`
4. Add environment variables (same as Railway)
5. Run migrations: `npx prisma migrate deploy`

### Frontend on Render (Static Site)
1. Create new **Static Site**
2. Connect GitHub repo
3. Set:
   - **Root Directory**: `frontend`
   - **Build Command**: `npm install && npm run build`
   - **Publish Directory**: `dist`
4. Add environment variable: `VITE_API_URL`

---

## Database Connection Troubleshooting

### Supabase Connection Issues
If migrations fail:

1. **Check Supabase Project Status**
   - Ensure project is active (not paused)
   - Free tier projects pause after 1 week of inactivity

2. **Verify Connection String**
   ```
   postgresql://postgres:[PASSWORD]@db.[PROJECT-REF].supabase.co:5432/postgres?sslmode=require
   ```

3. **Connection Pooling** (required for Render/production)
   - Use Supabase's **Connection pooling** URI
   - Replace the host `db.<ref>.supabase.co` with `aws-1-<region>.pooler.supabase.com`
   - Replace the user `postgres` with `postgres.<project-ref>`
   - Replace port `5432` with `6543`
   - `ENETUNREACH 2406:...:5432` means the direct IPv6 host was used

4. **Alternative: Run migrations locally**
   ```bash
   DATABASE_URL="your-supabase-url" npx prisma migrate deploy
   ```

---

## Post-Deployment Checklist

### Backend
- [ ] API health check: `GET https://your-backend.railway.app/api/health`
- [ ] Database migrations completed
- [ ] Environment variables set correctly
- [ ] CORS configured for frontend domain
- [ ] SSL/HTTPS enabled

### Frontend
- [ ] Site loads: `https://your-frontend.vercel.app`
- [ ] API_URL points to backend
- [ ] Authentication works (login/register)
- [ ] Events display correctly
- [ ] Booking flow functional
- [ ] Admin panel accessible

### Testing Production
```bash
# Test auth
curl -X POST https://your-backend.railway.app/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"password123","name":"Test User"}'

# Test events
curl https://your-backend.railway.app/api/events

# Test health
curl https://your-backend.railway.app/api/health
```

---

## Monitoring & Maintenance

### Railway Monitoring
- Check logs in Railway dashboard
- Set up notifications for errors
- Monitor resource usage

### Vercel Analytics
- Enable Vercel Analytics
- Monitor performance metrics
- Track deployment status

### Database Maintenance
- Supabase free tier: 500MB storage
- Monitor database size
- Set up backups (Supabase auto-backups daily)

---

## Scaling Considerations

### Free Tier Limits
- **Railway**: $5 free credit/month
- **Vercel**: 100GB bandwidth, unlimited deployments
- **Supabase**: 500MB database, 50,000 monthly active users

### Upgrade When Needed
- High traffic → Upgrade Railway + Vercel
- Large database → Upgrade Supabase
- Connection pooling → Use Supabase Pooler

---

## CI/CD Pipeline

### Automatic Deployments
Both Railway and Vercel deploy automatically on:
- Push to `main` branch
- Pull request merges

### Pre-deployment Checks
Create `.github/workflows/ci.yml`:

```yaml
name: CI
on: [push, pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '20'
      - name: Backend Tests
        run: |
          cd backend
          npm ci
          npx prisma generate
          npm run lint
          npm run test
      - name: Frontend Tests
        run: |
          cd frontend
          npm ci
          npm run lint
          npm run build
```

---

## Rollback Strategy

### Railway Rollback
1. Go to Deployments tab
2. Find previous successful deployment
3. Click "Redeploy"

### Vercel Rollback
1. Go to Deployments
2. Find previous deployment
3. Click "Promote to Production"

---

## Security Best Practices

### Production Environment Variables
- [ ] Strong JWT_SECRET (min 32 characters)
- [ ] Database password (strong, unique)
- [ ] Never commit .env files
- [ ] Use different secrets for staging/production

### HTTPS Only
- [ ] Railway: HTTPS automatic
- [ ] Vercel: HTTPS automatic
- [ ] Force HTTPS redirects

### Rate Limiting
Consider adding rate limiting middleware:
```bash
npm install @nestjs/throttler
```

---

## Support & Troubleshooting

### Common Issues

**"Can't reach database server"**
- Check DATABASE_URL format
- Verify Supabase project is active
- Try connection pooler port (6543)

**"CORS error in frontend"**
- Update CORS_ORIGIN in backend
- Check frontend is using correct API_URL
- Verify HTTPS on both ends

**"Module not found" errors**
- Run `npm ci` (not `npm install`)
- Clear build cache
- Regenerate Prisma client

---

**Deployment Date**: December 11, 2026  
**Last Updated**: December 11, 2026
