# Quick Frontend Implementation Guide

This guide provides copy-paste ready code for the essential frontend components.

## 1. Types (`src/types/index.ts`)

```typescript
export interface User {
  id: string;
  email: string;
  name: string;
  role: 'USER' | 'ADMIN';
  createdAt: string;
}

export interface Event {
  id: string;
  eventCode: string;
  name: string;
  venue: string;
  category: 'CONCERT' | 'CONFERENCE' | 'SPORTS' | 'THEATRE' | 'OTHER';
  dateTime: string;
  ticketPrice: number;
  seatsAvailable: number;
  createdAt: string;
  updatedAt: string;
}

export interface Booking {
  id: string;
  userId: string;
  eventId: string;
  tickets: number;
  totalPrice: number;
  status: 'CONFIRMED' | 'CANCELLED';
  bookedAt: string;
  event?: Event;
}

export interface AuthResponse {
  user: User;
  access_token: string;
}
```

## 2. API Layer (`src/api/index.ts`)

```typescript
import axios from '../lib/axios';
import type { User, Event, Booking, AuthResponse } from '../types';

// Auth API
export const authAPI = {
  register: (data: { email: string; password: string; name: string }) =>
    axios.post<AuthResponse>('/auth/register', data),
  
  login: (data: { email: string; password: string }) =>
    axios.post<AuthResponse>('/auth/login', data),
};

// Events API
export const eventsAPI = {
  getAll: (page = 1, limit = 10) =>
    axios.get<{ data: Event[]; meta: any }>(`/events?page=${page}&limit=${limit}`),
  
  search: (params: any) =>
    axios.get<{ data: Event[]; meta: any }>('/events/search', { params }),
  
  getById: (id: string) =>
    axios.get<Event>(`/events/${id}`),
  
  create: (data: Partial<Event>) =>
    axios.post<Event>('/events', data),
  
  update: (id: string, data: Partial<Event>) =>
    axios.patch<Event>(`/events/${id}`, data),
  
  delete: (id: string) =>
    axios.delete(`/events/${id}`),
  
  addSeats: (id: string, seats: number) =>
    axios.post(`/events/${id}/add-seats`, { seats }),
};

// Bookings API
export const bookingsAPI = {
  book: (eventId: string, tickets: number) =>
    axios.post<Booking>(`/bookings/events/${eventId}/book`, { tickets }),
  
  getMyBookings: () =>
    axios.get<Booking[]>('/bookings/me'),
  
  cancel: (id: string) =>
    axios.post<Booking>(`/bookings/${id}/cancel`),
};
```

## 3. Auth Store (`src/store/auth.ts`)

```typescript
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { User } from '../types';

interface AuthState {
  user: User | null;
  token: string | null;
  setAuth: (user: User, token: string) => void;
  logout: () => void;
  isAuthenticated: boolean;
  isAdmin: boolean;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      isAuthenticated: false,
      isAdmin: false,
      
      setAuth: (user, token) => {
        localStorage.setItem('token', token);
        set({
          user,
          token,
          isAuthenticated: true,
          isAdmin: user.role === 'ADMIN',
        });
      },
      
      logout: () => {
        localStorage.removeItem('token');
        set({
          user: null,
          token: null,
          isAuthenticated: false,
          isAdmin: false,
        });
      },
    }),
    {
      name: 'auth-storage',
    }
  )
);
```

## 4. Main App (`src/App.tsx`)

```typescript
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useAuthStore } from './store/auth';

// Pages (you'll create these)
import Login from './pages/Login';
import Register from './pages/Register';
import Events from './pages/Events';
import EventDetail from './pages/EventDetail';
import MyBookings from './pages/MyBookings';
import AdminDashboard from './pages/admin/Dashboard';

const queryClient = new QueryClient();

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  return isAuthenticated ? <>{children}</> : <Navigate to="/login" />;
}

function AdminRoute({ children }: { children: React.ReactNode }) {
  const isAdmin = useAuthStore((s) => s.isAdmin);
  return isAdmin ? <>{children}</> : <Navigate to="/" />;
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/" element={<Events />} />
          <Route path="/events/:id" element={<EventDetail />} />
          <Route
            path="/my-bookings"
            element={
              <ProtectedRoute>
                <MyBookings />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/*"
            element={
              <AdminRoute>
                <AdminDashboard />
              </AdminRoute>
            }
          />
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  );
}

export default App;
```

## 5. Sample Login Page (`src/pages/Login.tsx`)

```typescript
import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { authAPI } from '../api';
import { useAuthStore } from '../store/auth';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  
  const navigate = useNavigate();
  const setAuth = useAuthStore((s) => s.setAuth);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = await authAPI.login({ email, password });
      setAuth(response.data.user, response.data.access_token);
      navigate('/');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4">
      <div className="max-w-md w-full space-y-8">
        <div>
          <h2 className="text-center text-3xl font-extrabold text-gray-900">
            Sign in to your account
          </h2>
        </div>
        <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
              {error}
            </div>
          )}
          <div>
            <label htmlFor="email" className="sr-only">Email</label>
            <input
              id="email"
              type="email"
              required
              className="input"
              placeholder="Email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div>
            <label htmlFor="password" className="sr-only">Password</label>
            <input
              id="password"
              type="password"
              required
              className="input"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="btn-primary w-full"
          >
            {loading ? 'Signing in...' : 'Sign in'}
          </button>
          <p className="text-center text-sm text-gray-600">
            Don't have an account?{' '}
            <Link to="/register" className="text-primary-600 hover:text-primary-500">
              Register here
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}
```

## 6. Sample Events Page (`src/pages/Events.tsx`)

```typescript
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { eventsAPI } from '../api';
import { format } from 'date-fns';

export default function Events() {
  const [page, setPage] = useState(1);
  const { data, isLoading } = useQuery({
    queryKey: ['events', page],
    queryFn: () => eventsAPI.getAll(page),
  });

  if (isLoading) return <div>Loading...</div>;

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4">
        <h1 className="text-3xl font-bold mb-8">Upcoming Events</h1>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {data?.data.data.map((event) => (
            <Link
              key={event.id}
              to={`/events/${event.id}`}
              className="card p-6 hover:shadow-lg transition-shadow"
            >
              <div className="flex justify-between items-start mb-4">
                <h3 className="text-xl font-semibold">{event.name}</h3>
                <span className="badge-primary">{event.category}</span>
              </div>
              <div className="space-y-2 text-gray-600">
                <p>📍 {event.venue}</p>
                <p>📅 {format(new Date(event.dateTime), 'PPP p')}</p>
                <p>💰 ₹{event.ticketPrice}</p>
                <p>🪑 {event.seatsAvailable} seats available</p>
              </div>
            </Link>
          ))}
        </div>

        {/* Pagination */}
        <div className="mt-8 flex justify-center gap-2">
          <button
            onClick={() => setPage(p => Math.max(1, p - 1))}
            disabled={page === 1}
            className="btn-secondary"
          >
            Previous
          </button>
          <span className="px-4 py-2">Page {page}</span>
          <button
            onClick={() => setPage(p => p + 1)}
            className="btn-secondary"
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}
```

## 7. Update main.tsx

```typescript
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App.tsx';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
```

## Implementation Steps

1. Create the directory structure:
```bash
cd frontend/src
mkdir api store pages pages/admin components types hooks utils
```

2. Copy-paste the code above into respective files

3. Create remaining pages following the same pattern:
   - Register.tsx
   - EventDetail.tsx
   - MyBookings.tsx
   - admin/Dashboard.tsx

4. Add any missing UI components

5. Test locally:
```bash
npm run dev
```

6. Verify all features work

## Common Issues & Fixes

**Issue: "Cannot find module '@tanstack/react-query'"**
```bash
npm install @tanstack/react-query
```

**Issue: "axios is not defined"**
Check that axios.ts is properly imported

**Issue: "Token not being sent"**
Check localStorage has 'token' key and axios interceptor is set up

**Issue: CORS errors**
Ensure backend CORS_ORIGIN matches frontend URL

## Testing Checklist

- [ ] User can register
- [ ] User can login
- [ ] Token stored in localStorage
- [ ] Events list displays
- [ ] Event detail shows
- [ ] Booking works
- [ ] My Bookings shows bookings
- [ ] Cancel booking works
- [ ] Admin can create event
- [ ] Admin can delete event
- [ ] Responsive on mobile
- [ ] Errors display properly

That's it! This should give you a solid, working frontend. Customize the styling and add more features as needed.
