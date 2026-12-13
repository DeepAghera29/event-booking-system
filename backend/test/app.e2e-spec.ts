import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

const TEST_EMAILS = ['testuser@example.com', 'admin@example.com'];
const TEST_EVENT_CODES = [
  'CONCERT2026',
  'CONCERT2027',
  'CONCERT2028',
  'PAST001',
];

// These tests write to and delete rows from the configured database. Require
// an explicit opt-in so `npm run test:e2e` can never wipe a production DB by
// accident. Point DATABASE_URL at a disposable test database first.
if (process.env.E2E_ALLOW_DB_WRITES !== 'true') {
  throw new Error(
    'Refusing to run E2E tests against the configured database. ' +
      'Use a dedicated test database and set E2E_ALLOW_DB_WRITES=true.',
  );
}

describe('Event Booking System E2E Tests', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let userToken: string;
  let adminToken: string;
  let eventId: string;
  let bookingId: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    
    // Apply same validation pipe as main.ts
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        transform: true,
      }),
    );

    await app.init();

    prisma = app.get<PrismaService>(PrismaService);

    // Clean up only rows created by this suite, never the whole database.
    await prisma.booking.deleteMany({
      where: { user: { email: { in: TEST_EMAILS } } },
    });
    await prisma.event.deleteMany({
      where: { eventCode: { in: TEST_EVENT_CODES } },
    });
    await prisma.user.deleteMany({
      where: { email: { in: TEST_EMAILS } },
    });
  });

  afterAll(async () => {
    // Clean up only rows created by this suite, never the whole database.
    await prisma.booking.deleteMany({
      where: { user: { email: { in: TEST_EMAILS } } },
    });
    await prisma.event.deleteMany({
      where: { eventCode: { in: TEST_EVENT_CODES } },
    });
    await prisma.user.deleteMany({
      where: { email: { in: TEST_EMAILS } },
    });

    await prisma.$disconnect();
    await app.close();
  });

  describe('Authentication Flow', () => {
    it('should register a new user', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/auth/register')
        .send({
          email: 'testuser@example.com',
          password: 'password123',
          name: 'Test User',
        })
        .expect(201);

      expect(response.body).toHaveProperty('user');
      expect(response.body).toHaveProperty('access_token');
      expect(response.body.user.email).toBe('testuser@example.com');
      expect(response.body.user).not.toHaveProperty('password');

      userToken = response.body.access_token;
    });

    it('should not register user with duplicate email', async () => {
      await request(app.getHttpServer())
        .post('/api/auth/register')
        .send({
          email: 'testuser@example.com',
          password: 'password123',
          name: 'Test User',
        })
        .expect(409);
    });

    it('should login with correct credentials', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({
          email: 'testuser@example.com',
          password: 'password123',
        })
        .expect(200);

      expect(response.body).toHaveProperty('access_token');
      expect(response.body.user.email).toBe('testuser@example.com');
    });

    it('should not login with incorrect password', async () => {
      await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({
          email: 'testuser@example.com',
          password: 'wrongpassword',
        })
        .expect(401);
    });

    it('should register admin user', async () => {
      // First create user, then update to admin
      const response = await request(app.getHttpServer())
        .post('/api/auth/register')
        .send({
          email: 'admin@example.com',
          password: 'admin123',
          name: 'Admin User',
        })
        .expect(201);

      // Update user to admin role directly in database
      await prisma.user.update({
        where: { email: 'admin@example.com' },
        data: { role: 'ADMIN' },
      });

      // Login as admin
      const loginResponse = await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({
          email: 'admin@example.com',
          password: 'admin123',
        })
        .expect(200);

      adminToken = loginResponse.body.access_token;
    });
  });

  describe('Events Management (Admin)', () => {
    it('should create event as admin', async () => {
      const futureDate = new Date(Date.now() + 7 * 86400000); // 7 days from now

      const response = await request(app.getHttpServer())
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'CONCERT2026',
          name: 'Rock Concert 2026',
          venue: 'Madison Square Garden',
          category: 'CONCERT',
          dateTime: futureDate.toISOString(),
          ticketPrice: 99.99,
          seatsAvailable: 100,
        })
        .expect(201);

      expect(response.body).toHaveProperty('id');
      expect(response.body.name).toBe('Rock Concert 2026');
      expect(response.body.eventCode).toBe('CONCERT2026');

      eventId = response.body.id;
    });

    it('should not create event as regular user', async () => {
      const futureDate = new Date(Date.now() + 7 * 86400000);

      await request(app.getHttpServer())
        .post('/api/events')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          eventCode: 'CONCERT2027',
          name: 'Another Concert',
          venue: 'Test Venue',
          category: 'CONCERT',
          dateTime: futureDate.toISOString(),
          ticketPrice: 50.0,
          seatsAvailable: 50,
        })
        .expect(403);
    });

    it('should not create event without authentication', async () => {
      const futureDate = new Date(Date.now() + 7 * 86400000);

      await request(app.getHttpServer())
        .post('/api/events')
        .send({
          eventCode: 'CONCERT2028',
          name: 'Yet Another Concert',
          venue: 'Test Venue',
          category: 'CONCERT',
          dateTime: futureDate.toISOString(),
          ticketPrice: 50.0,
          seatsAvailable: 50,
        })
        .expect(401);
    });

    it('should get all events without authentication', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/events')
        .expect(200);

      expect(response.body).toHaveProperty('data');
      expect(response.body).toHaveProperty('meta');
      expect(Array.isArray(response.body.data)).toBe(true);
      expect(response.body.data.length).toBeGreaterThan(0);
    });

    it('should get event by id', async () => {
      const response = await request(app.getHttpServer())
        .get(`/api/events/${eventId}`)
        .expect(200);

      expect(response.body.id).toBe(eventId);
      expect(response.body.name).toBe('Rock Concert 2026');
    });

    it('should search events by name', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/events/search')
        .query({ name: 'rock' })
        .expect(200);

      expect(response.body.data.length).toBeGreaterThan(0);
      expect(response.body.data[0].name).toContain('Rock');
    });

    it('should update event as admin with PUT', async () => {
      const response = await request(app.getHttpServer())
        .put(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          ticketPrice: 109.99,
        })
        .expect(200);

      expect(response.body.ticketPrice).toBe('109.99');
    });

    it('should keep PATCH as a backwards-compatible alias', async () => {
      const response = await request(app.getHttpServer())
        .patch(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          ticketPrice: 119.99,
        })
        .expect(200);

      expect(response.body.ticketPrice).toBe('119.99');
    });

    it('should reject updating an event to an existing code', async () => {
      const futureDate = new Date(Date.now() + 7 * 86400000);

      await request(app.getHttpServer())
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'CONCERT2027',
          name: 'Second Concert',
          venue: 'Test Venue',
          category: 'CONCERT',
          dateTime: futureDate.toISOString(),
          ticketPrice: 50.0,
          seatsAvailable: 50,
        })
        .expect(201);

      await request(app.getHttpServer())
        .put(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'CONCERT2027',
        })
        .expect(409);
    });

    it('should add seats to event as admin', async () => {
      const response = await request(app.getHttpServer())
        .post(`/api/events/${eventId}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          seats: 50,
        })
        .expect(200);

      expect(response.body.seatsAvailable).toBe(150);
    });
  });

  describe('Booking Flow', () => {
    it('should create booking for authenticated user', async () => {
      const response = await request(app.getHttpServer())
        .post(`/api/events/${eventId}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          tickets: 2,
        })
        .expect(201);

      expect(response.body).toHaveProperty('id');
      expect(response.body.tickets).toBe(2);
      expect(response.body.status).toBe('CONFIRMED');
      expect(response.body.totalPrice).toBe('239.98'); // 2 * 119.99

      bookingId = response.body.id;
    });

    it('should not create booking without authentication', async () => {
      await request(app.getHttpServer())
        .post(`/api/events/${eventId}/book`)
        .send({
          tickets: 1,
        })
        .expect(401);
    });

    it('should not book more tickets than available', async () => {
      await request(app.getHttpServer())
        .post(`/api/events/${eventId}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          tickets: 200, // More than available
        })
        .expect(400);
    });

    it('should get user bookings', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.length).toBeGreaterThan(0);
      expect(response.body[0]).toHaveProperty('event');
    });

    it('should cancel own booking', async () => {
      const response = await request(app.getHttpServer())
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200);

      expect(response.body.status).toBe('CANCELLED');
    });

    it('should not cancel already cancelled booking', async () => {
      await request(app.getHttpServer())
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${userToken}`)
        .expect(400);
    });
  });

  describe('Business Rules Validation', () => {
    it('should not create event with past date', async () => {
      const pastDate = new Date(Date.now() - 86400000); // Yesterday

      await request(app.getHttpServer())
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'PAST001',
          name: 'Past Event',
          venue: 'Old Venue',
          category: 'CONCERT',
          dateTime: pastDate.toISOString(),
          ticketPrice: 50.0,
          seatsAvailable: 100,
        })
        .expect(400);
    });

    it('should not create event with duplicate event code', async () => {
      const futureDate = new Date(Date.now() + 7 * 86400000);

      await request(app.getHttpServer())
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'CONCERT2026', // Duplicate
          name: 'Duplicate Concert',
          venue: 'Test Venue',
          category: 'CONCERT',
          dateTime: futureDate.toISOString(),
          ticketPrice: 50.0,
          seatsAvailable: 100,
        })
        .expect(409);
    });

    it('should validate required fields in registration', async () => {
      await request(app.getHttpServer())
        .post('/api/auth/register')
        .send({
          email: 'incomplete@example.com',
          // Missing password and name
        })
        .expect(400);
    });

    it('should validate email format', async () => {
      await request(app.getHttpServer())
        .post('/api/auth/register')
        .send({
          email: 'invalid-email',
          password: 'password123',
          name: 'Test User',
        })
        .expect(400);
    });

    it('should validate positive ticket count', async () => {
      await request(app.getHttpServer())
        .post(`/api/events/${eventId}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          tickets: 0,
        })
        .expect(400);
    });
  });

  describe('Error Handling', () => {
    it('should return 404 for non-existent event', async () => {
      await request(app.getHttpServer())
        .get('/api/events/00000000-0000-0000-0000-000000000000')
        .expect(404);
    });

    it('should return 404 for non-existent booking', async () => {
      await request(app.getHttpServer())
        .post('/api/bookings/00000000-0000-0000-0000-000000000000/cancel')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(404);
    });

    it('should handle invalid UUID format', async () => {
      await request(app.getHttpServer())
        .get('/api/events/invalid-uuid')
        .expect(400);
    });
  });
});
