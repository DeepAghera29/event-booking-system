# Event Ticket Booking System

A full-stack event ticket booking platform built with modern web technologies, following Test-Driven Development (TDD) principles and clean architecture patterns.

## 🌐 Live Deployment

- **Frontend**: https://event-booking-system-beta-peach.vercel.app
- **Backend API**: https://event-booking-system-yno4.onrender.com/api
- **API Documentation**: https://event-booking-system-yno4.onrender.com/api-docs

> **Note**: Backend is deployed on Render's free tier and may take 30-60 seconds to wake up on first request after inactivity.

### Quick Test
1. Visit the [live frontend](https://event-booking-system-beta-peach.vercel.app)
2. Register a new account
3. Browse events and make a booking
4. View your QR code
5. Check the Analytics and Recommendations pages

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
- **Kiro (AI-powered IDE)** - Full-stack development, architecture design, testing, debugging
- Primary AI assistant for complete project implementation

### How I Used AI

This entire project was developed in collaboration with Kiro AI assistant. The complete conversation history, including all technical decisions, implementations, and problem-solving approaches, is documented in:

📄 **[Complete AI Chat History](./prompts/ai-chat-history.md)**

### High-Level Summary

**Development Phases:**
1. **Requirements Analysis** - AI extracted and analyzed requirements from PDF
2. **Backend Implementation** - Complete NestJS backend with authentication, events, bookings
3. **Frontend Implementation** - Full React frontend with TypeScript and Tailwind CSS
4. **Database Setup** - PostgreSQL (Supabase) configuration and schema design
5. **Premium Features** - QR codes, email notifications, analytics, recommendations
6. **UI/UX Enhancements** - HD images, animations, mobile responsiveness
7. **Testing & Quality** - 56 backend tests, build verification, bug fixes

### Key AI Contributions

**Architecture & Planning:**
- Tech stack recommendation (NestJS + React + PostgreSQL)
- Database schema design with Prisma
- API endpoint structure and RESTful patterns
- Component architecture and state management

**Implementation:**
- Complete backend (Auth, Events, Bookings, Analytics)
- Complete frontend (8 pages, 10+ components)
- QR code generation service
- Mock email notification system
- Analytics dashboard with charts
- Personalized recommendation algorithm
- Mobile-responsive navigation with hamburger menu

**Problem Solving:**
- SSL certificate error resolution (Supabase)
- Chart overlap fixes in Analytics page
- Currency localization (₹ Indian Rupees)
- Admin ticket limit enforcement
- Responsive design issues

**Technical Decisions:**
- Advised against MongoDB switch near deadline (risk assessment)
- Recommended keeping PostgreSQL for stability
- Suggested premium features for differentiation
- Guided deployment strategy

### Reflection on AI Impact

**Positive Impacts:**
- ✅ **Rapid Development**: Built full-stack application in 2 days
- ✅ **Code Quality**: Clean architecture, type safety, comprehensive testing
- ✅ **Best Practices**: Security patterns, error handling, validation
- ✅ **Problem Solving**: Quick debugging and issue resolution
- ✅ **Learning**: Understood complex patterns through AI explanations
- ✅ **Consistency**: Maintained consistent code style across entire project

**Challenges:**
- ⚠️ **Context Awareness**: Needed to provide clear requirements upfront
- ⚠️ **Decision Making**: Still required human judgment for business logic
- ⚠️ **Verification**: Manual testing to ensure everything works as expected

**Key Achievements with AI:**
- 📊 **56/56 backend tests passing**
- 🎨 **4 premium features implemented** (QR, Email, Analytics, Recommendations)
- 📱 **Fully responsive design** with mobile navigation
- 🖼️ **HD images and animations** throughout
- 🔒 **Security best practices** (JWT, bcrypt, validation)

**Key Takeaway:** AI-assisted development with Kiro transformed a 2-week project into a 2-day sprint without compromising quality. The AI handled implementation details while I focused on requirements, decisions, and testing. This collaboration model is highly effective for rapid prototyping and MVP development.

### Documentation

For complete transparency and learning purposes, the entire AI conversation is preserved in the `prompts/` folder, showing:
- Every prompt and AI response
- Technical decisions and rationale
- Problem-solving approaches
- Code generation process
- Debugging steps
- Testing strategies

This documentation serves as a learning resource and demonstrates responsible AI usage in software development.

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
