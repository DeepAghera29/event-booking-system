# 🚀 Local Testing Guide

This guide will help you test the entire application locally before deployment.

## ✅ Current Status

- ✅ **Database**: Connected to Supabase PostgreSQL
- ✅ **Backend**: Builds successfully, 55 tests passing
- ✅ **Frontend**: Builds successfully
- ✅ **Migrations**: Schema pushed to Supabase

---

## 📋 Step-by-Step Testing

### Step 1: Start Backend Server

Open **Terminal 1**:

```powershell
cd backend
npm run start:dev
```

**Expected Output:**
```
[Nest] 12345  - 12/11/2026, 2:30:00 PM     LOG [NestFactory] Starting Nest application...
[Nest] 12345  - 12/11/2026, 2:30:01 PM     LOG [InstanceLoader] AppModule dependencies initialized
[Nest] 12345  - 12/11/2026, 2:30:01 PM     LOG [RoutesResolver] AuthController {/api/auth}:
[Nest] 12345  - 12/11/2026, 2:30:01 PM     LOG [RouterExplorer] Mapped {/api/auth/register, POST} route
[Nest] 12345  - 12/11/2026, 2:30:01 PM     LOG [RouterExplorer] Mapped {/api/auth/login, POST} route
[Nest] 12345  - 12/11/2026, 2:30:01 PM     LOG [RoutesResolver] EventsController {/api/events}:
[Nest] 12345  - 12/11/2026, 2:30:01 PM     LOG [RouterExplorer] Mapped {/api/events, POST} route
[Nest] 12345  - 12/11/2026, 2:30:01 PM     LOG [RouterExplorer] Mapped {/api/events, GET} route
...
[Nest] 12345  - 12/11/2026, 2:30:02 PM     LOG [NestApplication] Nest application successfully started
[Nest] 12345  - 12/11/2026, 2:30:02 PM     LOG Application is running on: http://localhost:3000
```

✅ **Backend is ready when you see**: `Application is running on: http://localhost:3000`

---

### Step 2: Start Frontend Server

Open **Terminal 2** (keep backend running):

```powershell
cd frontend
npm run dev
```

**Expected Output:**
```
  VITE v8.4.2  ready in 234 ms

  ➜  Local:   http://localhost:5173/
  ➜  Network: use --host to expose
  ➜  press h + enter to show help
```

✅ **Frontend is ready at**: `http://localhost:5173`

---

### Step 3: Test API Endpoints (Optional)

Open **Terminal 3** (or use browser/Postman):

#### Test 1: Health Check
```powershell
curl http://localhost:3000
```
**Expected**: `"Hello World!"`

#### Test 2: Register User
```powershell
curl -X POST http://localhost:3000/api/auth/register `
  -H "Content-Type: application/json" `
  -d '{\"email\":\"test@example.com\",\"password\":\"password123\",\"name\":\"Test User\"}'
```

**Expected**: JSON with `user` and `access_token`

#### Test 3: Get Events (Empty initially)
```powershell
curl http://localhost:3000/api/events
```

**Expected**: 
```json
{
  "data": [],
  "meta": {
    "total": 0,
    "page": 1,
    "limit": 10,
    "totalPages": 0
  }
}
```

---

### Step 4: Test Frontend UI

**Open browser**: http://localhost:5173

#### Test Flow 1: User Registration & Login

1. **Click "Sign Up"** in top right
2. Fill form:
   - Name: `Test User`
   - Email: `test@example.com`
   - Password: `password123`
3. Click **"Create Account"**
4. ✅ Should redirect to Events page with "No events available" message

#### Test Flow 2: Create Admin User & Event

**In Terminal 3**, create admin user:

```powershell
# First, register admin
curl -X POST http://localhost:3000/api/auth/register `
  -H "Content-Type: application/json" `
  -d '{\"email\":\"admin@example.com\",\"password\":\"admin123\",\"name\":\"Admin User\"}'
```

**Copy the `access_token` from response, then update user to ADMIN** (this needs database access or Prisma Studio):

```powershell
# In backend directory
npx prisma studio
```

This opens Prisma Studio at http://localhost:5555:
1. Click on "User" table
2. Find `admin@example.com`
3. Change `role` from `USER` to `ADMIN`
4. Click **Save**

**Now login as admin in browser:**
1. Logout current user (top right)
2. Login with:
   - Email: `admin@example.com`
   - Password: `admin123`
3. Navigate to **"Admin"** tab (should now be visible)

#### Test Flow 3: Create Event (Admin)

In Admin panel:
1. Fill form:
   - **Event Code**: `CONCERT001`
   - **Name**: `Rock Festival 2026`
   - **Venue**: `Madison Square Garden`
   - **Category**: `CONCERT`
   - **Date & Time**: Any future date (e.g., Dec 20, 2026)
   - **Ticket Price**: `99.99`
   - **Seats Available**: `100`
2. Click **"Create Event"**
3. ✅ Event should appear in list below

#### Test Flow 4: Book Tickets (User)

1. Logout from admin account
2. Login as regular user (`test@example.com` / `password123`)
3. Go to **"Events"** tab
4. Click on "Rock Festival 2026"
5. Select **2 tickets**
6. Review:
   - Price per ticket: $99.99
   - Total: $199.98
7. Click **"Book Tickets"**
8. ✅ Success message appears
9. Go to **"My Bookings"** tab
10. ✅ See your booking listed

#### Test Flow 5: Cancel Booking

In "My Bookings":
1. Find your booking
2. Click **"Cancel Booking"**
3. Confirm cancellation
4. ✅ Status changes to "CANCELLED"
5. Go back to Events → Event Detail
6. ✅ Available seats increased by 2

---

### Step 5: Run All Tests

**In Terminal 3**:

```powershell
# Backend tests
cd backend
npm run test

# Should see: Test Files 4 passed (4), Tests 55 passed (55)
```

---

## 🎯 Success Checklist

After completing all steps, verify:

- [ ] Backend server starts without errors
- [ ] Frontend server starts and loads at http://localhost:5173
- [ ] Can register new user
- [ ] Can login successfully
- [ ] Can create events (as admin)
- [ ] Can view events list
- [ ] Can view event details
- [ ] Can book tickets
- [ ] Booking shows in "My Bookings"
- [ ] Can cancel booking
- [ ] Seats update correctly after booking/cancellation
- [ ] All 55 backend tests pass
- [ ] No console errors in browser dev tools

---

## 🐛 Troubleshooting

### Backend won't start
**Error**: "Can't reach database server"
**Solution**: 
1. Check `.env` file has correct `DATABASE_URL`
2. Verify Supabase project is active (not paused)
3. Try: `npx prisma db push`

### Frontend shows blank page
**Check**:
1. Backend is running on port 3000
2. No errors in browser console (F12)
3. `.env` has `VITE_API_URL=http://localhost:3000/api`

### "CORS error" in browser
**Solution**:
1. Backend `.env` has `CORS_ORIGIN=http://localhost:5173`
2. Restart backend server

### Events not loading
**Check**:
1. Network tab in browser (F12) - API calls succeeding?
2. Backend logs - any errors?
3. Try creating test event via curl command above

### Can't create admin user
**Solution**:
1. Use Prisma Studio: `npx prisma studio`
2. Manually change user role to `ADMIN`
3. Or create seed script (see DEPLOYMENT.md)

---

## 📸 Screenshots to Capture

For documentation/assessment:

1. ✅ Backend server running (terminal)
2. ✅ Frontend homepage
3. ✅ User registration/login page
4. ✅ Events list page
5. ✅ Event detail page with booking form
6. ✅ My Bookings page
7. ✅ Admin panel
8. ✅ Test results (55 passing)
9. ✅ Prisma Studio showing database tables
10. ✅ Browser DevTools showing successful API calls

---

## ⏱️ Estimated Time

- Initial setup: 5 minutes
- Testing all flows: 15-20 minutes
- Screenshots: 5 minutes
- **Total: ~30 minutes**

---

## 🚀 Ready for Deployment?

Once all checklist items pass:

1. **Commit all changes**: `git add -A && git commit -m "Complete local testing"`
2. **Push to GitHub**: `git push origin main`
3. **Follow DEPLOYMENT.md** for Railway + Vercel deployment

---

**Last Updated**: December 11, 2026 at 3:00 PM  
**Status**: ✅ All systems green for local testing
