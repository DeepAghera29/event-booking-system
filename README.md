# 🎟️ Event Ticket Booking System

A full-stack event booking platform for the Incubyte TDD kata. Users can discover
events, book a whole number of tickets, view QR-coded bookings, cancel before the
event starts, and receive personalised recommendations. Admins can create, edit,
and delete events, and add seats.

## 🌐 Live Deployment

| Service | URL |
| --- | --- |
| Frontend | https://event-booking-system-beta-peach.vercel.app |
| Backend API | https://event-booking-system-yno4.onrender.com/api |
| Health check | https://event-booking-system-yno4.onrender.com/api/health |

The backend runs on Render's free tier and may take 30–60 seconds to wake after
inactivity. The database is hosted on Supabase.

### Try it

1. Open the [live frontend](https://event-booking-system-beta-peach.vercel.app).
2. Register an account, or use the seeded admin credentials if you ran `npm run seed`.
3. Browse and filter events, open an event, and book tickets.
4. Open **My Bookings** to see the booking and its QR code, then cancel it.
5. Sign in as an admin to open **Admin Panel** and **Analytics**.

## 📸 Screenshots

### Browse and filter events

![Events page](docs/screenshots/events.png)

### Event details and booking

![Event detail](docs/screenshots/event-detail.png)

### My Bookings with QR code and conditional cancellation

![My bookings](docs/screenshots/my-bookings.png)

### Admin: create, edit, delete, and add seats

![Admin edit event](docs/screenshots/admin-edit.png)

### Admin analytics

![Analytics](docs/screenshots/analytics.png)

## ✨ Features

### Core

- Registration and login with JWT bearer tokens and bcrypt password hashing.
- Upcoming events list with pagination.
- Search and filters: name, venue, category, date range, and price range.
- Event detail page with live seat count.
- Booking with a whole-number ticket quantity from 1 to the seats available.
- Booking records store user, event, ticket count, total price snapshot, status,
  and booking timestamp.
- **My Bookings** shows confirmed/cancelled bookings, QR codes, and a Cancel button
  only when the booking can still be cancelled.
- Owner-only cancellation before the event starts; seats are returned exactly once.
- Past events and sold-out events cannot be booked; the Book button is disabled.
- Admin panel with create, **edit/update**, delete, and add-seats actions.
- Duplicate event codes are rejected on create **and** update with a clear `409`.

### Extra

- QR code for every confirmed booking.
- Admin analytics: bookings, revenue, popular events, category split, recent trend.
- Personalised recommendations based on the user's most-booked category.
- Responsive layout, mobile navigation, and accessible form labels.
- Mock email confirmations for bookings and cancellations.

## 🏗️ Architecture

```text
backend/                 NestJS + Prisma + PostgreSQL
  src/auth/              register/login, JWT strategy, role guard
  src/events/            events CRUD, search, analytics, recommendations
  src/bookings/          booking + cancellation transactions
  src/common/            guards, decorators, exceptions, email, QR
  prisma/schema.prisma   database model
  prisma/seed.js         reproducible admin + sample events
  test/                  gated E2E suite

frontend/                React + TypeScript + Vite
  src/pages/             Events, EventDetail, MyBookings, Admin, Analytics, ...
  src/components/        layout, UI primitives, event cards, QR modal
  src/api/               typed API client
  src/store/             auth store (Zustand)
```

The backend is split into feature modules. Controllers handle HTTP concerns,
services hold business rules, DTOs validate input, and Prisma owns persistence.
The frontend uses TanStack Query for server state and a small Zustand store for
the authenticated session.

## 🧰 Tech Stack

**Backend:** NestJS 12, TypeScript, Prisma 7, PostgreSQL, Passport JWT, bcrypt,
class-validator, Vitest, QRCode.

**Frontend:** React 19, TypeScript, Vite, React Router 7, TanStack Query 5,
Tailwind CSS 3, Zustand, React Hook Form + Zod, Recharts, Framer Motion.

## 🚀 Local Development

### Prerequisites

- Node.js 20+ (tested on Node 22)
- PostgreSQL 14+ (or a Supabase project)
- npm

### 1. Backend

```bash
cd backend
npm install
cp .env.example .env
# Edit .env: DATABASE_URL and JWT_SECRET

# Create the tables from prisma/schema.prisma
npx prisma db push

# Optional: create an admin and five sample events
npm run seed

# Start the API on http://localhost:3000/api
npm run start:dev
```

`npm run seed` reads `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` from `.env`.
The local defaults are `admin@eventbooking.com` / `Admin@12345`. **Change them
before deploying.** Seeding is idempotent: it upserts by email and event code.

### 2. Frontend

```bash
cd frontend
npm install
cp .env.example .env
# VITE_API_URL=http://localhost:3000/api

npm run dev
```

The app runs at `http://localhost:5173`.

### Environment variables

Backend:

```dotenv
DATABASE_URL="postgresql://user:password@host:5432/postgres"
JWT_SECRET="replace-with-a-long-random-string"
JWT_EXPIRATION="7d"
PORT=3000
NODE_ENV="development"
CORS_ORIGIN="http://localhost:5173"
SEED_ADMIN_EMAIL="admin@eventbooking.com"
SEED_ADMIN_PASSWORD="Admin@12345"
```

Frontend:

```dotenv
VITE_API_URL="http://localhost:3000/api"
```

> Supabase note: use the Supavisor pooler host
> (`aws-1-<region>.pooler.supabase.com:6543`). The direct `db.<ref>.supabase.co`
> host is IPv6-only and cannot be reached from Render.

## 🧪 Tests

```bash
cd backend
npm test          # 62 unit tests
npm run test:cov  # unit tests + coverage
npm run build     # production build
```

See **[docs/TEST_REPORT.md](docs/TEST_REPORT.md)** for the full result and coverage
table. Current unit coverage: **59.39% statements, 69.62% branches, 60.61% lines**.

The E2E suite is included but **gated**, because it writes to the database:

```bash
# Use a disposable test database, never production
E2E_ALLOW_DB_WRITES=true npm run test:e2e
```

It refuses to run without that variable and only cleans up its own test users,
events, and bookings.

## 📚 API Reference

Base URL: `/api`. Protected routes require `Authorization: Bearer <token>`.

### Auth

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| POST | `/auth/register` | Public | Create an account |
| POST | `/auth/login` | Public | Receive a JWT and user profile |

### Events

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| GET | `/events` | Public | Upcoming events, paginated |
| GET | `/events/search` | Public | Filter by `name`, `venue`, `category`, `dateFrom`, `dateTo`, `priceMin`, `priceMax` |
| GET | `/events/:id` | Public | Event details |
| GET | `/events/recommendations` | User | Recommendations for the current user |
| GET | `/events/analytics` | Admin | Booking and revenue analytics |
| POST | `/events` | Admin | Create an event |
| PUT | `/events/:id` | Admin | Update an event |
| PATCH | `/events/:id` | Admin | Backwards-compatible alias for PUT |
| DELETE | `/events/:id` | Admin | Delete an event with no confirmed bookings |
| POST | `/events/:id/add-seats` | Admin | Increase seats available |
| POST | `/events/:id/book` | User | Book tickets |

### Bookings

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| GET | `/bookings/me` | User | Current user's bookings + QR codes |
| POST | `/bookings/:id/cancel` | Owner | Cancel before the event starts |

### Example

```bash
# Login
curl -X POST https://event-booking-system-yno4.onrender.com/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@eventbooking.com","password":"Admin@12345"}'

# Book two tickets
curl -X POST https://event-booking-system-yno4.onrender.com/api/events/<event-id>/book \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"tickets":2}'

# Update with PUT (the assessment's required verb)
curl -X PUT https://event-booking-system-yno4.onrender.com/api/events/<event-id> \
  -H "Authorization: Bearer <admin-token>" \
  -H "Content-Type: application/json" \
  -d '{"ticketPrice":1500}'
```

OpenAPI/Swagger is not bundled; the tables above are the endpoint reference.

## 📏 Business Rules

- Event codes are unique. Creating or updating to an existing code returns
  `409 Conflict` with the conflicting code in the message.
- Events must be created or updated to a future date.
- Ticket quantity must be a whole number (`1 ≤ tickets ≤ seatsAvailable`).
- Past events cannot be booked.
- A booking stores the ticket price at booking time, so later price changes do
  not rewrite history.
- Only the booking owner can cancel.
- Cancellation is allowed only before the event starts and only once. Seats are
  restored exactly once.
- Admins cannot delete an event that still has confirmed bookings.
- Admin users can book tickets like any other user; there is no special ticket cap.

## 🔒 Concurrency and Data Integrity

Booking uses a database transaction plus a **conditional decrement**:

```ts
const result = await tx.event.updateMany({
  where: { id: eventId, seatsAvailable: { gte: tickets } },
  data: { seatsAvailable: { decrement: tickets } },
});
if (result.count !== 1) throw new BusinessException('Not enough seats');
```

Two simultaneous requests can read the same seat count, but only the request that
still satisfies `seatsAvailable >= tickets` updates the row. Seats never go
negative and a booking is never created without seats being reserved.

Cancellation uses the same idea: `updateMany` changes the status from `CONFIRMED`
to `CANCELLED` only once, and only the successful request restores seats. A
double-cancel race cannot inflate the seat count.

## 🗄️ Database Schema

```prisma
enum UserRole { USER ADMIN }

enum EventCategory { CONCERT CONFERENCE SPORTS THEATRE OTHER }

enum BookingStatus { CONFIRMED CANCELLED }

model User {
  id        String    @id @default(uuid())
  email     String    @unique
  password  String
  name      String
  role      UserRole  @default(USER)
  bookings  Booking[]
  createdAt DateTime  @default(now())
  updatedAt DateTime  @updatedAt
  @@map("users")
}

model Event {
  id             String        @id @default(uuid())
  eventCode      String        @unique
  name           String
  description    String        @default("")
  imageUrl       String        @default("")
  venue          String
  category       EventCategory
  dateTime       DateTime
  ticketPrice    Decimal       @db.Decimal(10, 2)
  seatsAvailable Int
  bookings       Booking[]
  createdAt      DateTime      @default(now())
  updatedAt      DateTime      @updatedAt

  @@index([dateTime])
  @@index([category])
  @@index([eventCode])
  @@map("events")
}

model Booking {
  id         String        @id @default(uuid())
  userId     String
  eventId    String
  tickets    Int
  totalPrice Decimal       @db.Decimal(10, 2)
  status     BookingStatus @default(CONFIRMED)
  bookedAt   DateTime      @default(now())
  user       User          @relation(fields: [userId], references: [id], onDelete: Cascade)
  event      Event         @relation(fields: [eventId], references: [id], onDelete: Cascade)

  @@index([userId])
  @@index([eventId])
  @@index([status])
  @@map("bookings")
}
```

## 🔐 Security

- Passwords are hashed with bcrypt; hashes are never returned by the API.
- JWTs are verified by a Passport strategy and a global auth guard.
- `@Roles(ADMIN)` protects every admin route.
- DTOs use `class-validator` with `whitelist` and `forbidNonWhitelisted`.
- Prisma uses parameterised queries, which prevents SQL injection.
- CORS is restricted to local development and this project's Vercel domains.
- Credentials in the raw AI transcript under `prompts/` are redacted.

## ☁️ Deployment

**Backend (Render):** build `npm install && npx prisma generate && npm run build`,
start `npm run start:prod`, with `DATABASE_URL` (Supabase pooler), `JWT_SECRET`,
`NODE_ENV=production`, and `CORS_ORIGIN` set.

**Frontend (Vercel):** build `npm run build`, output `dist`, with
`VITE_API_URL=https://event-booking-system-yno4.onrender.com/api`.

## 🤖 My AI Usage

### Tools

- **Kiro** (Claude Sonnet 4.5) — primary implementation assistant for the backend,
  frontend, database schema, deployment, and initial tests.
- **OpenCode** (DeepSeek V4.1 Flash) — final audit and hardening pass: requirement
  review, PUT support, duplicate-code handling, race-safe seat updates, admin edit
  UI, filters, seed script, tests, and documentation.

### Raw history

The complete, unedited session stores are committed under [`prompts/`](prompts/):

- `prompts/kiro-session-2026-12-11/messages.jsonl` — 2,820 Kiro records, kept in
  the JSONL format Kiro saved, in original order.
- `prompts/kiro-session-2026-12-11/session.json` — Kiro session metadata.
- `prompts/opencode-session-2026-12-13/messages.jsonl` — the OpenCode audit session.

Only credentials (database URLs, JWTs, API keys, password values) were replaced
with `[REDACTED]`, as the assessment permits. Nothing was summarised, reordered,
or converted. [`docs/ai-development-summary.md`](docs/ai-development-summary.md)
is a separate human-readable overview, not a substitute for the raw files.

New commits from the final pass carry:

```text
Co-authored-by: OpenCode <AI@users.noreply.github.com>
```

### How I used AI

I used AI as a pair programmer: it proposed schemas, endpoints, components, and
tests; I chose the stack, supplied the requirements, ran the app, tested the live
deployment, and decided what to keep. The most useful pattern was asking the AI to
critique its own work against the assessment, then verifying each claim in the
code and against the running API.

The final audit found and fixed real problems:

- The API documented `PUT` but only implemented `PATCH`; both now work.
- Event codes could not be updated, and a duplicate code on update was not checked;
  `eventCode` is now editable and conflicts return `409`.
- Booking read seats and then decremented them, which allowed overselling under
  concurrency; it now uses an atomic conditional decrement.
- Cancellation could restore seats twice under a race; it now flips status
  conditionally.
- The admin UI had no edit/update form; it now does.
- A non-required "admins can book at most 2 tickets" rule contradicted the stated
  ticket rules; it was removed.
- The E2E suite deleted every booking and event in the configured database; it is
  now scoped and gated.
- The README claimed optimistic locking, rate limiting, Helmet, audit logging,
  Swagger, and frontend tests that did not exist; those claims were removed.

### Reflection

**What worked well:** AI made it fast to produce a coherent full-stack slice and
to explore alternatives. It was especially good at boilerplate, DTO validation,
and turning a requirement into a test.

**What needed human control:** AI confidently claimed features that were not
implemented, and it wrote tests after implementation while describing the process
as strict red-green-refactor. I learned to verify claims by reading code, running
the suite, and exercising the deployed API. If I repeated the project, I would
commit a failing test before each behaviour and keep the commit history as the
evidence.

**Takeaway:** AI is a force multiplier when the human owns requirements,
verification, and the final decision. The transcript is included so reviewers can
see both the useful output and the corrections.

## ⚠️ Known Limitations

- Email confirmations are mocked; no SMTP/provider is configured.
- No payment gateway; booking confirms immediately.
- No frontend unit/component tests yet.
- The E2E suite needs a disposable database and is opt-in.
- The frontend bundle is a single ~950 KB chunk; route-level code splitting is a
  sensible next step.

## 🛣️ Future Enhancements

- Real email delivery and calendar invites.
- Payments and refunds.
- WebSocket seat updates.
- Waiting list for sold-out events.
- Route-level code splitting.
- CI pipeline running lint, unit tests, and the gated E2E suite.
- Frontend component tests with Vitest and Testing Library.

## 📝 License

Created for the Incubyte assessment. See the repository owner for reuse terms.

## 🙏 Acknowledgements

NestJS, Prisma, React, Vite, Tailwind CSS, TanStack Query, and the open-source
community.
