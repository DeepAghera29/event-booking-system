# Frontend Implementation Guide

## Complete Frontend Structure Needed

Due to context and time constraints, here's the comprehensive structure needed:

```
frontend/
├── src/
│   ├── api/
│   │   ├── axios.ts              # Axios instance with interceptors
│   │   ├── auth.api.ts           # Auth API calls
│   │   ├── events.api.ts         # Events API calls
│   │   └── bookings.api.ts       # Bookings API calls
│   ├── components/
│   │   ├── common/
│   │   │   ├── Button.tsx
│   │   │   ├── Input.tsx
│   │   │   ├── Card.tsx
│   │   │   ├── Badge.tsx
│   │   │   ├── Loading.tsx
│   │   │   ├── ErrorMessage.tsx
│   │   │   └── EmptyState.tsx
│   │   ├── layout/
│   │   │   ├── Header.tsx
│   │   │   ├── Footer.tsx
│   │   │   └── Layout.tsx
│   │   ├── auth/
│   │   │   ├── LoginForm.tsx
│   │   │   ├── RegisterForm.tsx
│   │   │   └── ProtectedRoute.tsx
│   │   ├── events/
│   │   │   ├── EventCard.tsx
│   │   │   ├── EventList.tsx
│   │   │   ├── EventFilters.tsx
│   │   │   ├── EventDetail.tsx
│   │   │   └── BookingModal.tsx
│   │   ├── bookings/
│   │   │   ├── BookingCard.tsx
│   │   │   └── BookingList.tsx
│   │   └── admin/
│   │       ├── EventForm.tsx
│   │       ├── AddSeatsModal.tsx
│   │       └── AdminLayout.tsx
│   ├── pages/
│   │   ├── Home.tsx
│   │   ├── Login.tsx
│   │   ├── Register.tsx
│   │   ├── Events.tsx
│   │   ├── EventDetail.tsx
│   │   ├── MyBookings.tsx
│   │   ├── Admin/
│   │   │   ├── Dashboard.tsx
│   │   │   ├── ManageEvents.tsx
│   │   │   └── CreateEvent.tsx
│   │   └── NotFound.tsx
│   ├── store/
│   │   └── auth.store.ts         # Zustand store for auth
│   ├── hooks/
│   │   ├── useAuth.ts
│   │   ├── useEvents.ts
│   │   └── useBookings.ts
│   ├── types/
│   │   ├── auth.types.ts
│   │   ├── event.types.ts
│   │   └── booking.types.ts
│   ├── utils/
│   │   ├── cn.ts                 # Class name merger
│   │   ├── formatters.ts         # Date, currency formatters
│   │   └── validators.ts         # Form validation schemas
│   ├── App.tsx
│   ├── main.tsx
│   └── index.css
├── index.html
├── vite.config.ts
├── tailwind.config.js
├── postcss.config.js
├── tsconfig.json
└── package.json
```

## Key Implementation Details

### 1. API Layer
- Axios instance with base URL from env
- Request interceptor to add JWT token
- Response interceptor for error handling
- Automatic token refresh logic

### 2. State Management
- Zustand for auth state (user, token, login/logout)
- TanStack Query for server state (caching, refetching)

### 3. Routing
- React Router v6
- Protected routes for authenticated pages
- Admin-only routes with role check
- Redirect logic (unauthenticated → login, authenticated → dashboard)

### 4. Forms
- React Hook Form for form state
- Zod for validation schemas
- Error display inline
- Loading states on submit

### 5. Design System
- Custom Tailwind theme with primary/secondary colors
- Reusable components (Button, Input, Card, Badge)
- Consistent spacing and typography
- Dark mode support (optional)

### 6. Features

#### Authentication
- Login page with email/password
- Register page with validation
- JWT token storage in localStorage
- Automatic logout on token expiry
- Protected route wrapper

#### Events
- Event listing with pagination
- Search bar with debounce
- Filters: category, date range, price range
- Event cards with image, name, venue, date, price
- Event detail page with full information
- Book button with ticket selection modal
- Sold out badge when no seats
- Past event badge (cannot book)

#### Bookings
- My Bookings page
- List of user's bookings
- Booking cards with event details
- Cancel button (only for future events)
- Booking status badges (confirmed/cancelled)
- Empty state when no bookings

#### Admin
- Admin dashboard with statistics
- Manage events table
- Create event form with all fields
- Edit event form
- Delete event with confirmation
- Add seats modal
- Role-based access

### 7. UX Enhancements
- Loading skeletons instead of spinners
- Toast notifications for success/error
- Optimistic UI updates
- Smooth animations with Framer Motion
- Responsive design (mobile-first)
- Keyboard navigation
- ARIA labels for accessibility

### 8. Error Handling
- Global error boundary
- API error display
- Form validation errors
- 404 page
- Network error handling

## Implementation Priority

1. **Core Setup** (1 hour)
   - API layer with axios
   - Auth store with Zustand
   - Router setup
   - Base layout

2. **Authentication** (2 hours)
   - Login page
   - Register page
   - Protected routes
   - Token management

3. **Events** (3 hours)
   - Event listing
   - Event filters
   - Event detail
   - Booking modal

4. **Bookings** (2 hours)
   - My Bookings page
   - Booking cards
   - Cancel functionality

5. **Admin** (2 hours)
   - Admin layout
   - Create event
   - Manage events
   - Add seats

6. **Polish** (2 hours)
   - Responsive design
   - Loading states
   - Error handling
   - Animations

## Quick Start Command

After frontend is complete:
```bash
cd frontend
npm install
npm run dev
```

Backend must be running on http://localhost:3000

## Testing Credentials

After creating an admin user via backend:
- Admin: admin@example.com / password
- User: user@example.com / password

## Deployment

Frontend deploys to Vercel:
1. Push to GitHub
2. Connect repository to Vercel
3. Set VITE_API_URL environment variable
4. Deploy

Backend URL in production will be from Railway/Render.
