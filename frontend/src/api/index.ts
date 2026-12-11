import axios from '../lib/axios';
import type { User, Event, Booking, AuthResponse, PaginatedResponse } from '../types';

// Auth API
export const authAPI = {
  register: (data: { email: string; password: string; name: string }) =>
    axios.post<AuthResponse>('/auth/register', data),
  
  login: (data: { email: string; password: string }) =>
    axios.post<AuthResponse>('/auth/login', data),
};

// Events API
export const eventsAPI = {
  getAll: (page = 1, limit = 12) =>
    axios.get<PaginatedResponse<Event>>(`/events?page=${page}&limit=${limit}`),
  
  search: (params: {
    name?: string;
    venue?: string;
    category?: string;
    dateFrom?: string;
    dateTo?: string;
    priceMin?: number;
    priceMax?: number;
    page?: number;
    limit?: number;
  }) =>
    axios.get<PaginatedResponse<Event>>('/events/search', { params }),
  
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
    axios.post<Booking>(`/events/${eventId}/book`, { tickets }),
  
  getMyBookings: () =>
    axios.get<Booking[]>('/bookings/me'),
  
  cancel: (id: string) =>
    axios.post<Booking>(`/bookings/${id}/cancel`),
};
