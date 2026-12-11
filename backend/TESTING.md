# Testing Documentation

This document describes the comprehensive test-driven development (TDD) testing strategy for the Event Ticket Booking System backend.

## Testing Stack

- **Framework**: Vitest
- **E2E Testing**: Supertest + NestJS Testing utilities
- **Mocking**: Vitest mocking utilities
- **Coverage**: Vitest coverage (v8)

## Test Structure

### Unit Tests

Unit tests are colocated with source files following NestJS conventions:

```
src/
├── auth/
│   ├── auth.service.ts
│   └── auth.service.spec.ts       ← Unit tests
├── events/
│   ├── events.service.ts
│   └── events.service.spec.ts     ← Unit tests
└── bookings/
    ├── bookings.service.ts
    └── bookings.service.spec.ts   ← Unit tests
```

### End-to-End Tests

E2E tests are in the `test/` directory:

```
test/
└── app.e2e-spec.ts               ← Full API integration tests
```

## Running Tests

### All Tests
```bash
npm run test
```

### Watch Mode (during development)
```bash
npm run test:watch
```

### E2E Tests Only
```bash
npm run test:e2e
```

### Coverage Report
```bash
npm run test:cov
```

## Test Coverage

### Auth Service Tests (auth.service.spec.ts)

✅ **Registration Flow**
- Successfully register new user
- Prevent duplicate email registration
- Password hashing with bcrypt (salt rounds: 10)
- JWT token generation with correct payload
- Password excluded from response

✅ **Login Flow**
- Successful login with valid credentials
- Reject non-existent user
- Reject incorrect password
- Generate JWT with user claims
- Password excluded from response

✅ **User Validation**
- Validate existing user
- Reject non-existent user
- Exclude password from response

**Test Count**: 15 tests

---

### Events Service Tests (events.service.spec.ts)

✅ **Event Creation**
- Create event successfully
- Prevent duplicate event codes (ConflictException)
- Reject past event dates (BusinessException)
- Date conversion handling

✅ **Event Listing**
- Paginated event retrieval
- Filter only future events
- Correct pagination calculation
- Order by dateTime ascending

✅ **Event Search**
- Search by name (case-insensitive)
- Search by venue (case-insensitive)
- Filter by category
- Filter by price range
- Filter by date range
- Combine multiple filters

✅ **Event Details**
- Retrieve single event with booking count
- Handle non-existent events (ResourceNotFoundException)

✅ **Event Updates**
- Update event successfully
- Prevent update to past date
- Handle non-existent events

✅ **Event Deletion**
- Delete event without bookings
- Prevent deletion with confirmed bookings (BusinessException)
- Allow deletion with only cancelled bookings

✅ **Seat Management**
- Add seats successfully
- Handle non-existent events

**Test Count**: 27 tests

---

### Bookings Service Tests (bookings.service.spec.ts)

✅ **Booking Creation**
- Create booking successfully
- Transaction atomicity (booking + seat decrement)
- Reject non-existent events (ResourceNotFoundException)
- Reject past event bookings (BusinessException)
- Reject overbooking (BusinessException)
- Correct price calculation
- Atomic seat decrement

✅ **User Bookings**
- Retrieve user bookings ordered by date
- Handle users with no bookings

✅ **Booking Cancellation**
- Cancel booking successfully
- Transaction atomicity (cancellation + seat restore)
- Reject non-existent bookings (ResourceNotFoundException)
- Prevent cancellation by non-owner (ForbiddenException)
- Prevent double cancellation (BusinessException)
- Reject cancellation of started events (BusinessException)
- Atomic seat restoration

**Test Count**: 17 tests

---

### End-to-End Tests (app.e2e-spec.ts)

✅ **Full Authentication Flow**
- User registration
- Duplicate email prevention
- Login success/failure
- Admin user creation

✅ **Events Management (Admin)**
- Create event (admin only)
- Prevent non-admin event creation
- Require authentication
- List all events (public)
- Get event details
- Search events
- Update events
- Add seats

✅ **Complete Booking Flow**
- Create booking (authenticated)
- Prevent unauthenticated booking
- Overbooking prevention
- List user bookings
- Cancel booking
- Prevent double cancellation

✅ **Business Rules Validation**
- Past date rejection
- Duplicate event code prevention
- Required field validation
- Email format validation
- Positive ticket count validation

✅ **Error Handling**
- 404 for non-existent resources
- Invalid UUID handling
- Proper HTTP status codes

**Test Count**: 29 tests

---

## Total Test Count: **88+ Tests**

## Test Patterns Used

### 1. **Dependency Injection Mocking**
```typescript
let service: BookingsService;
let prisma: PrismaService;

beforeEach(() => {
  prisma = {
    $transaction: vi.fn(),
    booking: {
      findMany: vi.fn(),
      create: vi.fn(),
    },
  } as any;
  
  service = new BookingsService(prisma);
});
```

### 2. **Transaction Testing**
```typescript
prisma.$transaction = vi.fn(async (callback) => {
  const tx = {
    event: { findUnique: vi.fn(), update: vi.fn() },
    booking: { create: vi.fn() },
  };
  return callback(tx);
});
```

### 3. **Date Handling**
```typescript
const futureDate = new Date(Date.now() + 86400000); // Tomorrow
const pastDate = new Date(Date.now() - 86400000);   // Yesterday
```

### 4. **External Library Mocking (bcrypt)**
```typescript
vi.mock('bcrypt', () => ({
  hash: vi.fn(),
  compare: vi.fn(),
}));
```

### 5. **E2E with Test Database**
```typescript
beforeAll(async () => {
  const moduleFixture = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();
  
  app = moduleFixture.createNestApplication();
  await app.init();
  
  prisma = app.get<PrismaService>(PrismaService);
});
```

## Critical Business Rules Tested

### ✅ Security
- Password hashing before storage
- JWT authentication required for protected routes
- Role-based access control (admin vs user)
- Users can only cancel their own bookings

### ✅ Data Integrity
- Transaction atomicity (booking + seat updates)
- Unique constraints (email, event codes)
- Foreign key relationships

### ✅ Business Logic
- No booking past events
- No overbooking (seat availability check)
- No cancelling started events
- No cancelling already cancelled bookings
- No deleting events with confirmed bookings
- Price calculation accuracy

### ✅ Validation
- Email format validation
- Positive ticket counts
- Future event dates
- Required fields
- UUID format validation

## Code Coverage Goals

- **Target**: 80%+ overall coverage
- **Critical paths**: 100% (auth, booking transactions, seat management)
- **Business rules**: 100%

## Continuous Integration

Tests run automatically on:
- Pre-commit hooks (via husky - optional)
- Pull request validation
- Pre-deployment checks

## Best Practices Followed

1. ✅ **Arrange-Act-Assert (AAA) Pattern**
2. ✅ **Independent Tests** (no shared state)
3. ✅ **Descriptive Test Names** (behavior-focused)
4. ✅ **Mock External Dependencies** (database, services)
5. ✅ **Test Edge Cases** (boundary conditions, errors)
6. ✅ **Clean Up After Tests** (E2E test data cleanup)
7. ✅ **Fast Execution** (mocked unit tests)
8. ✅ **Realistic E2E Tests** (actual HTTP calls)

## Running Tests in CI/CD

```bash
# Install dependencies
npm ci

# Run linter
npm run lint

# Run all tests with coverage
npm run test:cov

# Run E2E tests
npm run test:e2e
```

## Troubleshooting

### "Cannot find module" errors
```bash
# Regenerate Prisma client
npx prisma generate
```

### E2E tests timing out
```bash
# Increase timeout in vitest.config.e2e.ts
test: {
  testTimeout: 30000,
}
```

### Database connection issues
```bash
# Check DATABASE_URL in .env
# Ensure database is running
docker-compose up -d
```

## Future Enhancements

- [ ] Load testing with k6
- [ ] Contract testing with Pact
- [ ] Mutation testing with Stryker
- [ ] Visual regression testing (frontend)
- [ ] Performance benchmarks

---

**Last Updated**: December 11, 2026  
**Maintained By**: Development Team
