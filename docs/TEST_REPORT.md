# Test Report

**Project:** Event Ticket Booking System  
**Date:** 13 December 2026  
**Runner:** Vitest 4.1.12 (backend)

## Commands

```bash
cd backend
npm test          # unit tests
npm run test:cov  # unit tests + V8 coverage
npm run build     # TypeScript/Nest production build
```

## Result

```text
Test Files  4 passed (4)
     Tests  62 passed (62)
  Duration  2.69s
```

| Spec file | Area |
| --- | --- |
| `src/app.controller.spec.ts` | App health controller |
| `src/auth/auth.service.spec.ts` | Registration, login, password hashing, duplicate email |
| `src/events/events.service.spec.ts` | Create/list/search/update/delete, unique event codes, future dates, add seats |
| `src/bookings/bookings.service.spec.ts` | Booking, seat limits, whole-number tickets, past events, cancellation, double-cancel, atomic seat updates |

## Coverage

```text
All files          |   59.39 |    69.62 |   51.78 |   60.61
 src               |     100 |       50 |     100 |     100
 src/auth          |     100 |       90 |     100 |     100
 src/bookings      |   92.45 |    84.37 |     100 |   92.45
 src/events        |   58.82 |    77.14 |      40 |   61.22
 src/prisma        |    6.66 |        0 |       0 |    6.66
 src/common/...    |   10.81 |        0 |       0 |   11.42
```

Uncovered areas are the QR/email adapters (mocked at the service boundary), the Prisma connection bootstrap, and the analytics/recommendation queries. These are integration concerns rather than core booking rules; covering them would require either a database-backed test suite or adapter fakes.

## End-to-end suite

`backend/test/app.e2e-spec.ts` covers registration/login, admin event management, PUT and PATCH updates, duplicate-code rejection, booking, cancellation, and validation errors.

The suite writes to the configured database, so it is **explicitly gated**:

```bash
# Use a disposable database, never production
E2E_ALLOW_DB_WRITES=true npm run test:e2e
```

Without that variable the suite exits before touching the database. Cleanup is scoped to the test emails and event codes, so it cannot delete unrelated events or bookings.

## Frontend

```text
vite build -> 1062 modules transformed, build succeeded
```

The frontend has no automated test runner configured. UI behaviour was verified manually against the live API (booking, cancellation, admin edit, filters, responsive layout) and the production build compiles cleanly.
