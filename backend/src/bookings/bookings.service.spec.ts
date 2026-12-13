import { describe, it, expect, beforeEach, vi } from 'vitest';
import { BookingsService } from './bookings.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { EmailService } from '../common/services/email.service.js';
import { QRCodeService } from '../common/services/qrcode.service.js';
import {
  BusinessException,
  ResourceNotFoundException,
  ForbiddenException,
} from '../common/exceptions/business.exception.js';

describe('BookingsService', () => {
  let service: BookingsService;
  let prisma: PrismaService;
  let emailService: EmailService;
  let qrCodeService: QRCodeService;

  beforeEach(() => {
    prisma = {
      $transaction: vi.fn(),
      booking: {
        findMany: vi.fn(),
        findUnique: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
        updateMany: vi.fn(),
      },
      event: {
        findUnique: vi.fn(),
        update: vi.fn(),
        updateMany: vi.fn(),
      },
    } as any;

    emailService = {
      sendBookingConfirmation: vi.fn().mockResolvedValue(undefined),
      sendCancellationConfirmation: vi.fn().mockResolvedValue(undefined),
    } as any;

    qrCodeService = {
      generateBookingQRCode: vi.fn().mockResolvedValue('data:image/png;base64,mock-qr-code'),
    } as any;

    service = new BookingsService(prisma, emailService, qrCodeService);
  });

  describe('create', () => {
    const eventId = 'event-123';
    const userId = 'user-456';
    const createBookingDto = { tickets: 2 };

    it('should create a booking successfully', async () => {
      const mockEvent = {
        id: eventId,
        name: 'Test Concert',
        ticketPrice: 50.0,
        seatsAvailable: 100,
        dateTime: new Date(Date.now() + 86400000), // Tomorrow
      };

      const mockBooking = {
        id: 'booking-789',
        userId,
        eventId,
        tickets: 2,
        totalPrice: 100.0,
        status: 'CONFIRMED',
        event: {
          id: eventId,
          name: mockEvent.name,
          venue: 'Test Venue',
          dateTime: mockEvent.dateTime,
          ticketPrice: mockEvent.ticketPrice,
        },
      };

      prisma.$transaction = vi.fn(async (callback) => {
        const tx = {
          user: {
            findUnique: vi.fn().mockResolvedValue({ id: userId }),
          },
          event: {
            findUnique: vi.fn().mockResolvedValue(mockEvent),
            updateMany: vi.fn().mockResolvedValue({ count: 1 }),
          },
          booking: {
            create: vi.fn().mockResolvedValue(mockBooking),
          },
        };
        return callback(tx);
      });

      const result = await service.create(eventId, userId, createBookingDto);

      expect(result.qrCode).toBe('data:image/png;base64,mock-qr-code');
      expect(result.tickets).toBe(2);
      expect(result.totalPrice).toBe(100.0);
      expect(qrCodeService.generateBookingQRCode).toHaveBeenCalledWith({
        bookingId: 'booking-789',
        eventId: eventId,
        eventName: 'Test Concert',
        userId: userId,
        tickets: 2,
        timestamp: expect.any(String),
      });
      expect(emailService.sendBookingConfirmation).toHaveBeenCalled();
    });

    it('should throw ResourceNotFoundException when event does not exist', async () => {
      prisma.$transaction = vi.fn(async (callback) => {
        const tx = {
          user: {
            findUnique: vi.fn().mockResolvedValue({ id: userId }),
          },
          event: {
            findUnique: vi.fn().mockResolvedValue(null),
          },
        };
        return callback(tx);
      });

      await expect(
        service.create(eventId, userId, createBookingDto),
      ).rejects.toThrow(ResourceNotFoundException);
    });

    it('should throw BusinessException when booking for past event', async () => {
      const mockEvent = {
        id: eventId,
        dateTime: new Date(Date.now() - 86400000), // Yesterday
        seatsAvailable: 100,
      };

      prisma.$transaction = vi.fn(async (callback) => {
        const tx = {
          user: {
            findUnique: vi.fn().mockResolvedValue({ role: 'USER' }),
          },
          event: {
            findUnique: vi.fn().mockResolvedValue(mockEvent),
          },
        };
        return callback(tx);
      });

      await expect(
        service.create(eventId, userId, createBookingDto),
      ).rejects.toThrow(BusinessException);
    });

    it('should allow an admin to book more than 2 tickets', async () => {
      const mockEvent = {
        id: eventId,
        name: 'Test Concert',
        ticketPrice: 50.0,
        seatsAvailable: 100,
        dateTime: new Date(Date.now() + 86400000),
      };

      prisma.$transaction = vi.fn(async (callback) => {
        const tx = {
          user: {
            findUnique: vi.fn().mockResolvedValue({ id: userId, role: 'ADMIN' }),
          },
          event: {
            findUnique: vi.fn().mockResolvedValue(mockEvent),
            updateMany: vi.fn().mockResolvedValue({ count: 1 }),
          },
          booking: {
            create: vi.fn().mockResolvedValue({
              id: 'booking-admin',
              userId,
              eventId,
              tickets: 3,
              totalPrice: 150,
              status: 'CONFIRMED',
              event: mockEvent,
            }),
          },
        };
        return callback(tx);
      });

      const result = await service.create(eventId, userId, { tickets: 3 });

      expect(result.tickets).toBe(3);
    });

    it('should reject a non-whole ticket count', async () => {
      await expect(
        service.create(eventId, userId, { tickets: 1.5 }),
      ).rejects.toThrow('Ticket count must be a whole number of at least 1');

      expect(prisma.$transaction).not.toHaveBeenCalled();
    });

    it('should throw BusinessException when not enough seats available', async () => {
      const mockEvent = {
        id: eventId,
        dateTime: new Date(Date.now() + 86400000),
        seatsAvailable: 1,
        ticketPrice: 50.0,
      };

      prisma.$transaction = vi.fn(async (callback) => {
        const tx = {
          user: {
            findUnique: vi.fn().mockResolvedValue({ id: userId }),
          },
          event: {
            findUnique: vi.fn().mockResolvedValue(mockEvent),
          },
        };
        return callback(tx);
      });

      await expect(
        service.create(eventId, userId, createBookingDto),
      ).rejects.toThrow(BusinessException);
    });

    it('should reject the booking when the conditional seat update loses a race', async () => {
      const mockEvent = {
        id: eventId,
        dateTime: new Date(Date.now() + 86400000),
        seatsAvailable: 5,
        ticketPrice: 50.0,
      };

      prisma.$transaction = vi.fn(async (callback) => {
        const tx = {
          user: {
            findUnique: vi.fn().mockResolvedValue({ id: userId }),
          },
          event: {
            findUnique: vi.fn().mockResolvedValue(mockEvent),
            updateMany: vi.fn().mockResolvedValue({ count: 0 }),
          },
          booking: {
            create: vi.fn(),
          },
        };
        return callback(tx);
      });

      await expect(
        service.create(eventId, userId, createBookingDto),
      ).rejects.toThrow(BusinessException);
    });

    it('should calculate total price correctly', async () => {
      const mockEvent = {
        id: eventId,
        name: 'Test Event',
        ticketPrice: 75.5,
        seatsAvailable: 100,
        dateTime: new Date(Date.now() + 86400000),
      };

      const expectedTotal = 75.5 * 3;

      prisma.$transaction = vi.fn(async (callback) => {
        const tx = {
          user: {
            findUnique: vi.fn().mockResolvedValue({ id: userId }),
          },
          event: {
            findUnique: vi.fn().mockResolvedValue(mockEvent),
            updateMany: vi.fn().mockResolvedValue({ count: 1 }),
          },
          booking: {
            create: vi.fn((args) => {
              expect(args.data.totalPrice).toBe(expectedTotal);
              return Promise.resolve({
                ...args.data,
                id: 'booking-123',
                event: mockEvent,
              });
            }),
          },
        };
        return callback(tx);
      });

      await service.create(eventId, userId, { tickets: 3 });
    });

    it('should decrement seats available atomically', async () => {
      const mockEvent = {
        id: eventId,
        ticketPrice: 50.0,
        seatsAvailable: 100,
        dateTime: new Date(Date.now() + 86400000),
      };

      const updateMock = vi.fn().mockResolvedValue({ count: 1 });

      prisma.$transaction = vi.fn(async (callback) => {
        const tx = {
          user: {
            findUnique: vi.fn().mockResolvedValue({ id: userId }),
          },
          event: {
            findUnique: vi.fn().mockResolvedValue(mockEvent),
            updateMany: updateMock,
          },
          booking: {
            create: vi.fn().mockResolvedValue({
              id: 'booking-123',
              tickets: 2,
              event: mockEvent,
            }),
          },
        };
        return callback(tx);
      });

      await service.create(eventId, userId, { tickets: 2 });

      expect(updateMock).toHaveBeenCalledWith({
        where: {
          id: eventId,
          seatsAvailable: { gte: 2 },
        },
        data: {
          seatsAvailable: {
            decrement: 2,
          },
        },
      });
    });
  });

  describe('findUserBookings', () => {
    it('should return user bookings ordered by bookedAt desc', async () => {
      const userId = 'user-123';
      const mockBookings = [
        {
          id: 'booking-1',
          userId,
          tickets: 2,
          bookedAt: new Date('2026-12-10'),
          event: {
            id: 'event-1',
            name: 'Event 1',
            venue: 'Venue 1',
          },
        },
        {
          id: 'booking-2',
          userId,
          tickets: 1,
          bookedAt: new Date('2026-12-09'),
          event: {
            id: 'event-2',
            name: 'Event 2',
            venue: 'Venue 2',
          },
        },
      ];

      prisma.booking.findMany = vi.fn().mockResolvedValue(mockBookings);

      const result = await service.findUserBookings(userId);

      expect(result).toEqual(mockBookings);
      expect(prisma.booking.findMany).toHaveBeenCalledWith({
        where: { userId },
        include: {
          event: {
            select: {
              id: true,
              name: true,
              venue: true,
              category: true,
              dateTime: true,
              ticketPrice: true,
              eventCode: true,
            },
          },
        },
        orderBy: {
          bookedAt: 'desc',
        },
      });
    });

    it('should return empty array when user has no bookings', async () => {
      prisma.booking.findMany = vi.fn().mockResolvedValue([]);

      const result = await service.findUserBookings('user-123');

      expect(result).toEqual([]);
    });
  });

  describe('cancel', () => {
    const bookingId = 'booking-123';
    const userId = 'user-456';

    it('should cancel booking successfully', async () => {
      const mockBooking = {
        id: bookingId,
        userId,
        eventId: 'event-123',
        tickets: 2,
        status: 'CONFIRMED',
        event: {
          id: 'event-123',
          dateTime: new Date(Date.now() + 86400000), // Tomorrow
        },
      };

      const cancelledBooking = {
        ...mockBooking,
        status: 'CANCELLED',
        event: {
          name: 'Test Event',
          venue: 'Test Venue',
          dateTime: mockBooking.event.dateTime,
        },
      };

      prisma.$transaction = vi.fn(async (callback) => {
        const tx = {
          booking: {
            findUnique: vi
              .fn()
              .mockResolvedValueOnce(mockBooking)
              .mockResolvedValueOnce(cancelledBooking),
            updateMany: vi.fn().mockResolvedValue({ count: 1 }),
          },
          event: {
            update: vi.fn(),
          },
        };
        return callback(tx);
      });

      const result = await service.cancel(bookingId, userId);

      expect(result.status).toBe('CANCELLED');
    });

    it('should throw ResourceNotFoundException when booking does not exist', async () => {
      prisma.$transaction = vi.fn(async (callback) => {
        const tx = {
          booking: {
            findUnique: vi.fn().mockResolvedValue(null),
          },
        };
        return callback(tx);
      });

      await expect(service.cancel(bookingId, userId)).rejects.toThrow(
        ResourceNotFoundException,
      );
    });

    it('should throw ForbiddenException when user is not the booking owner', async () => {
      const mockBooking = {
        id: bookingId,
        userId: 'different-user',
        status: 'CONFIRMED',
        event: {
          dateTime: new Date(Date.now() + 86400000),
        },
      };

      prisma.$transaction = vi.fn(async (callback) => {
        const tx = {
          booking: {
            findUnique: vi.fn().mockResolvedValue(mockBooking),
          },
        };
        return callback(tx);
      });

      await expect(service.cancel(bookingId, userId)).rejects.toThrow(
        ForbiddenException,
      );
    });

    it('should throw BusinessException when booking is already cancelled', async () => {
      const mockBooking = {
        id: bookingId,
        userId,
        status: 'CANCELLED',
        event: {
          dateTime: new Date(Date.now() + 86400000),
        },
      };

      prisma.$transaction = vi.fn(async (callback) => {
        const tx = {
          booking: {
            findUnique: vi.fn().mockResolvedValue(mockBooking),
          },
        };
        return callback(tx);
      });

      await expect(service.cancel(bookingId, userId)).rejects.toThrow(
        BusinessException,
      );
    });

    it('should throw BusinessException when event has already started', async () => {
      const mockBooking = {
        id: bookingId,
        userId,
        status: 'CONFIRMED',
        event: {
          dateTime: new Date(Date.now() - 86400000), // Yesterday
        },
      };

      prisma.$transaction = vi.fn(async (callback) => {
        const tx = {
          booking: {
            findUnique: vi.fn().mockResolvedValue(mockBooking),
          },
        };
        return callback(tx);
      });

      await expect(service.cancel(bookingId, userId)).rejects.toThrow(
        BusinessException,
      );
    });

    it('should restore seats atomically when cancelling', async () => {
      const mockBooking = {
        id: bookingId,
        userId,
        eventId: 'event-123',
        tickets: 3,
        status: 'CONFIRMED',
        event: {
          id: 'event-123',
          dateTime: new Date(Date.now() + 86400000),
        },
      };

      const updateEventMock = vi.fn();

      prisma.$transaction = vi.fn(async (callback) => {
        const tx = {
          booking: {
            findUnique: vi
              .fn()
              .mockResolvedValueOnce(mockBooking)
              .mockResolvedValueOnce({
                ...mockBooking,
                status: 'CANCELLED',
                event: { name: 'Test', venue: 'Venue', dateTime: new Date() },
              }),
            updateMany: vi.fn().mockResolvedValue({ count: 1 }),
          },
          event: {
            update: updateEventMock,
          },
        };
        return callback(tx);
      });

      await service.cancel(bookingId, userId);

      expect(updateEventMock).toHaveBeenCalledWith({
        where: { id: 'event-123' },
        data: {
          seatsAvailable: {
            increment: 3,
          },
        },
      });
    });

    it('should not restore seats twice when two cancels race', async () => {
      const mockBooking = {
        id: bookingId,
        userId,
        eventId: 'event-123',
        tickets: 3,
        status: 'CONFIRMED',
        event: {
          id: 'event-123',
          dateTime: new Date(Date.now() + 86400000),
        },
      };

      const updateEventMock = vi.fn();

      prisma.$transaction = vi.fn(async (callback) => {
        const tx = {
          booking: {
            findUnique: vi.fn().mockResolvedValue(mockBooking),
            updateMany: vi.fn().mockResolvedValue({ count: 0 }),
          },
          event: {
            update: updateEventMock,
          },
        };
        return callback(tx);
      });

      await expect(service.cancel(bookingId, userId)).rejects.toThrow(
        'Booking is already cancelled',
      );
      expect(updateEventMock).not.toHaveBeenCalled();
    });
  });
});
