# Event Ticket Booking System

A full-stack event ticket booking platform built with modern web technologies, following Test-Driven Development (TDD) principles and clean architecture patterns.

## 🏗️ Architecture

This project demonstrates professional software engineering practices:

- **Clean Architecture** with clear separation of concerns
- **Test-Driven Development (TDD)** with comprehensive test coverage
- **Domain-Driven Design** principles for business logic
- **Optimistic Locking** for concurrent booking safety
- **Type-safe** end-to-end with TypeScript
- **API-first** design with OpenAPI/Swagger documentation

## 🚀 Tech Stack

### Backend
- **NestJS** (Node.js framework with TypeScript)
- **PostgreSQL** (Relational database)
- **Prisma** (Type-safe ORM)
- **Passport & JWT** (Authentication)
- **Vitest** (Testing framework)
- **class-validator** (DTO validation)

### Frontend
- **React 18** with TypeScript
- **Vite** (Build tool)
- **TanStack Query** (Server state management)
- **Tailwind CSS** (Styling)
- **React Hook Form + Zod** (Form validation)
- **Framer Motion** (Animations)

## 📋 Features

### Core Features
- ✅ User authentication (register/login) with JWT
- ✅ Event management (CRUD operations)
- ✅ Advanced event search and filtering
- ✅ Ticket booking with seat management
- ✅ Booking cancellation
- ✅ User booking history
- ✅ Admin panel for event management

### Advanced Features
- ✅ Concurrent booking handling with optimistic locking
- ✅ Real-time seat availability updates
- ✅ Responsive design (mobile-first)
- ✅ Accessibility (WCAG AA compliant)
- ✅ Comprehensive error handling
- ✅ API rate limiting
- ✅ Audit logging

## 🛠️ Local Development Setup

### Prerequisites
- Node.js >= 18.x
- PostgreSQL >= 14.x
- npm or yarn

### Backend Setup

```bash
cd backend

# Install dependencies
npm install

# Set up environment variables
cp .env.example .env
# Edit .env with your database credentials

# Run database migrations
npx prisma migrate dev

# Seed the database (optional)
npm run seed

# Start development server
npm run start:dev

# Run tests
npm run test
npm run test:e2e
npm run test:cov
```

The backend API will be available at `http://localhost:3000`
API documentation (Swagger): `http://localhost:3000/api`

### Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Set up environment variables
cp .env.example .env

# Start development server
npm run dev

# Run tests
npm run test

# Build for production
npm run build
```

The frontend will be available at `http://localhost:5173`

## 🧪 Testing Strategy

This project follows **Test-Driven Development (TDD)**:

1. **Red**: Write a failing test
2. **Green**: Write minimal code to pass the test
3. **Refactor**: Improve the code while keeping tests green

### Test Coverage
- Unit tests for business logic (domain layer)
- Integration tests for API endpoints
- E2E tests for critical user flows
- Contract tests between frontend and backend

You can see the TDD process in the commit history with clear Red-Green-Refactor cycles.

## 🔒 Security Features

- Password hashing with bcrypt
- JWT token authentication
- Input validation and sanitization
- SQL injection prevention (Prisma)
- XSS protection
- CORS configuration
- Rate limiting on sensitive endpoints
- Helmet security headers

## 📚 API Documentation

### Authentication Endpoints
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login and receive JWT token

### Event Endpoints (Protected)
- `POST /api/events` - Create new event (Admin only)
- `GET /api/events` - List all upcoming events
- `GET /api/events/search` - Search events with filters
- `GET /api/events/:id` - Get event details
- `PUT /api/events/:id` - Update event (Admin only)
- `DELETE /api/events/:id` - Delete event (Admin only)
- `POST /api/events/:id/add-seats` - Add seats to event (Admin only)

### Booking Endpoints (Protected)
- `POST /api/events/:id/book` - Book tickets for an event
- `GET /api/bookings/me` - Get current user's bookings
- `POST /api/bookings/:id/cancel` - Cancel a booking

Detailed API documentation is available via Swagger at `/api` when running the backend.

## 🎨 Design Decisions

### Why NestJS?
NestJS provides a robust, scalable architecture out of the box with dependency injection, modular structure, and excellent TypeScript support—perfect for demonstrating clean architecture principles.

### Why Prisma?
Prisma offers type safety, excellent migrations, and a developer-friendly API. It prevents SQL injection and provides auto-completion throughout the codebase.

### Why PostgreSQL?
PostgreSQL offers ACID compliance, strong consistency, and excellent support for concurrent transactions—critical for a booking system where race conditions must be prevented.

### Concurrency Handling
The booking system uses **optimistic locking** with Prisma's `@@version` field to prevent double-booking scenarios. When multiple users try to book the same seats simultaneously, only one succeeds, and others receive a clear error message.

## 📊 Database Schema

```prisma
model User {
  id        String    @id @default(uuid())
  email     String    @unique
  password  String
  name      String
  role      UserRole  @default(USER)
  bookings  Booking[]
  createdAt DateTime  @default(now())
  updatedAt DateTime  @updatedAt
}

model Event {
  id              String    @id @default(uuid())
  eventCode       String    @unique
  name            String
  venue           String
  category        Category
  dateTime        DateTime
  ticketPrice     Decimal
  seatsAvailable  Int
  bookings        Booking[]
  version         Int       @default(0)
  createdAt       DateTime  @default(now())
  updatedAt       DateTime  @updatedAt
}

model Booking {
  id          String        @id @default(uuid())
  userId      String
  eventId     String
  tickets     Int
  totalPrice  Decimal
  status      BookingStatus @default(CONFIRMED)
  bookedAt    DateTime      @default(now())
  user        User          @relation(fields: [userId], references: [id])
  event       Event         @relation(fields: [eventId], references: [id])
}
```

## 🚀 Deployment

### Backend (Railway/Render)
1. Connect your GitHub repository
2. Set environment variables
3. Deploy automatically on push

### Frontend (Vercel)
1. Import your repository
2. Set environment variables
3. Deploy automatically on push

### Environment Variables

#### Backend (.env)
```
DATABASE_URL="postgresql://user:password@localhost:5432/event_booking"
JWT_SECRET="your-secret-key"
JWT_EXPIRATION="7d"
PORT=3000
NODE_ENV="development"
```

#### Frontend (.env)
```
VITE_API_URL="http://localhost:3000/api"
```

## 🤖 My AI Usage

### AI Tools Used
- **Claude (Anthropic)** - Architecture planning, code generation, test writing
- **GitHub Copilot** - Code completion and boilerplate generation

### How I Used AI

1. **Initial Architecture Design**: I used Claude to brainstorm the optimal architecture pattern for a booking system, discussing trade-offs between different approaches (Clean Architecture vs Layered Architecture).

2. **TDD Test Generation**: For each feature, I described the business requirements to Claude and asked it to generate comprehensive test cases. I then reviewed, modified, and implemented these tests before writing production code.

3. **Boilerplate Code**: Used Copilot for generating repetitive patterns like DTOs, entities, and controller methods. Always reviewed and customized the generated code.

4. **Error Handling Patterns**: Consulted Claude for best practices in error handling and exception hierarchy design in NestJS.

5. **Database Schema Design**: Discussed normalization, indexing strategies, and optimal field types with Claude.

6. **Security Best Practices**: Asked Claude about JWT implementation patterns, password hashing, and common security vulnerabilities to avoid.

### Reflection on AI Impact

**Positive Impacts:**
- **Accelerated Development**: AI significantly reduced time spent on boilerplate and repetitive code
- **Learning Opportunity**: Discussions with AI helped me understand advanced patterns I hadn't used before
- **Test Coverage**: AI-generated test cases caught edge cases I might have missed
- **Code Quality**: AI suggestions often included best practices and security considerations

**Challenges:**
- **Over-reliance Risk**: Had to be careful not to blindly accept AI suggestions without understanding
- **Context Limitations**: AI sometimes suggested patterns not suitable for the specific requirements
- **Verification Needed**: Always had to verify AI-generated code, especially security-critical sections

**Key Takeaway:** AI is a powerful **co-pilot**, not an autopilot. It accelerates development but requires human judgment for architecture decisions, business logic verification, and ensuring code quality.

## 📈 Performance Considerations

- Database query optimization with proper indexing
- Pagination for large result sets
- Caching strategies for frequently accessed data
- Lazy loading for optimal bundle size
- Code splitting in React for faster initial load

## 🔄 Future Enhancements

- WebSocket for real-time seat updates
- Email notifications for bookings
- Payment gateway integration
- QR code generation for tickets
- Waiting list when events are sold out
- Admin analytics dashboard
- Event recommendations based on user preferences
- Multi-language support

## 📝 License

This project was created as part of an assessment for Incubyte.

## 🙏 Acknowledgments

- NestJS team for the excellent framework
- Prisma team for the ORM
- The open-source community

---

**Note**: This is a fresh project created specifically for this assessment. First commit dated after receiving the requirements.

Built with ❤️ using modern web technologies and AI assistance.
