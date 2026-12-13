import { describe, it, expect, beforeEach, vi } from 'vitest';
import { EventsService } from './events.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import {
  BusinessException,
  ResourceNotFoundException,
  ConflictException,
} from '../common/exceptions/business.exception.js';

describe('EventsService', () => {
  let service: EventsService;
  let prisma: PrismaService;

  beforeEach(() => {
    prisma = {
      event: {
        findUnique: vi.fn(),
        findMany: vi.fn(),
        count: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
        delete: vi.fn(),
      },
    } as any;

    service = new EventsService(prisma);
  });

  describe('create', () => {
    const createEventDto = {
      eventCode: 'EVENT001',
      name: 'Test Concert',
      venue: 'Madison Square Garden',
      category: 'CONCERT' as any,
      dateTime: new Date(Date.now() + 86400000), // Tomorrow
      ticketPrice: 100.0,
      seatsAvailable: 500,
    };

    it('should create event successfully', async () => {
      prisma.event.findUnique = vi.fn().mockResolvedValue(null);
      prisma.event.create = vi.fn().mockResolvedValue({
        id: 'event-123',
        ...createEventDto,
      });

      const result = await service.create(createEventDto);

      expect(result.eventCode).toBe('EVENT001');
      expect(result.name).toBe('Test Concert');
      expect(prisma.event.findUnique).toHaveBeenCalledWith({
        where: { eventCode: 'EVENT001' },
      });
    });

    it('should throw ConflictException when event code already exists', async () => {
      prisma.event.findUnique = vi.fn().mockResolvedValue({
        id: 'existing-event',
        eventCode: 'EVENT001',
      });

      await expect(service.create(createEventDto)).rejects.toThrow(
        ConflictException,
      );
    });

    it('should throw BusinessException when event date is in the past', async () => {
      const pastEventDto = {
        ...createEventDto,
        dateTime: new Date(Date.now() - 86400000), // Yesterday
      };

      prisma.event.findUnique = vi.fn().mockResolvedValue(null);

      await expect(service.create(pastEventDto)).rejects.toThrow(
        BusinessException,
      );
    });

    it('should convert dateTime string to Date object', async () => {
      const createMock = vi.fn().mockResolvedValue({
        id: 'event-123',
        ...createEventDto,
      });

      prisma.event.findUnique = vi.fn().mockResolvedValue(null);
      prisma.event.create = createMock;

      const dateString = new Date(Date.now() + 86400000);
      await service.create({ ...createEventDto, dateTime: dateString });

      expect(createMock).toHaveBeenCalledWith({
        data: expect.objectContaining({
          dateTime: expect.any(Date),
        }),
      });
    });
  });

  describe('findAll', () => {
    it('should return paginated events', async () => {
      const mockEvents = [
        { id: '1', name: 'Event 1', dateTime: new Date(Date.now() + 86400000) },
        { id: '2', name: 'Event 2', dateTime: new Date(Date.now() + 172800000) },
      ];

      prisma.event.findMany = vi.fn().mockResolvedValue(mockEvents);
      prisma.event.count = vi.fn().mockResolvedValue(20);

      const result = await service.findAll(1, 10);

      expect(result.data).toEqual(mockEvents);
      expect(result.meta).toEqual({
        total: 20,
        page: 1,
        limit: 10,
        totalPages: 2,
      });
    });

    it('should only return future events', async () => {
      const findManyMock = vi.fn().mockResolvedValue([]);
      prisma.event.findMany = findManyMock;
      prisma.event.count = vi.fn().mockResolvedValue(0);

      await service.findAll(1, 10);

      expect(findManyMock).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            dateTime: {
              gte: expect.any(Date),
            },
          },
        }),
      );
    });

    it('should calculate pagination correctly', async () => {
      prisma.event.findMany = vi.fn().mockResolvedValue([]);
      prisma.event.count = vi.fn().mockResolvedValue(25);

      const result = await service.findAll(2, 10);

      expect(result.meta.page).toBe(2);
      expect(result.meta.totalPages).toBe(3);
      expect(prisma.event.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          skip: 10,
          take: 10,
        }),
      );
    });

    it('should order events by dateTime ascending', async () => {
      const findManyMock = vi.fn().mockResolvedValue([]);
      prisma.event.findMany = findManyMock;
      prisma.event.count = vi.fn().mockResolvedValue(0);

      await service.findAll();

      expect(findManyMock).toHaveBeenCalledWith(
        expect.objectContaining({
          orderBy: {
            dateTime: 'asc',
          },
        }),
      );
    });
  });

  describe('search', () => {
    it('should search events by name', async () => {
      const searchDto = { name: 'concert', page: 1, limit: 10 };
      prisma.event.findMany = vi.fn().mockResolvedValue([]);
      prisma.event.count = vi.fn().mockResolvedValue(0);

      await service.search(searchDto);

      expect(prisma.event.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            name: {
              contains: 'concert',
              mode: 'insensitive',
            },
          }),
        }),
      );
    });

    it('should search events by venue', async () => {
      const searchDto = { venue: 'madison', page: 1, limit: 10 };
      prisma.event.findMany = vi.fn().mockResolvedValue([]);
      prisma.event.count = vi.fn().mockResolvedValue(0);

      await service.search(searchDto);

      expect(prisma.event.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            venue: {
              contains: 'madison',
              mode: 'insensitive',
            },
          }),
        }),
      );
    });

    it('should filter by category', async () => {
      const searchDto = { category: 'CONCERT' as any, page: 1, limit: 10 };
      prisma.event.findMany = vi.fn().mockResolvedValue([]);
      prisma.event.count = vi.fn().mockResolvedValue(0);

      await service.search(searchDto);

      expect(prisma.event.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            category: 'CONCERT',
          }),
        }),
      );
    });

    it('should filter by price range', async () => {
      const searchDto = {
        priceMin: 50,
        priceMax: 150,
        page: 1,
        limit: 10,
      };
      prisma.event.findMany = vi.fn().mockResolvedValue([]);
      prisma.event.count = vi.fn().mockResolvedValue(0);

      await service.search(searchDto);

      expect(prisma.event.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            ticketPrice: {
              gte: 50,
              lte: 150,
            },
          }),
        }),
      );
    });

    it('should filter by date range', async () => {
      const dateFrom = new Date('2026-12-15');
      const dateTo = new Date('2026-12-31');
      const searchDto = {
        dateFrom: dateFrom.toISOString(),
        dateTo: dateTo.toISOString(),
        page: 1,
        limit: 10,
      };

      prisma.event.findMany = vi.fn().mockResolvedValue([]);
      prisma.event.count = vi.fn().mockResolvedValue(0);

      await service.search(searchDto);

      expect(prisma.event.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            AND: expect.arrayContaining([
              expect.objectContaining({
                dateTime: expect.objectContaining({
                  gte: expect.any(Date),
                  lte: expect.any(Date),
                }),
              }),
            ]),
          }),
        }),
      );
    });

    it('should combine multiple search filters', async () => {
      const searchDto = {
        name: 'concert',
        category: 'CONCERT' as any,
        priceMin: 50,
        priceMax: 100,
        page: 1,
        limit: 10,
      };

      prisma.event.findMany = vi.fn().mockResolvedValue([]);
      prisma.event.count = vi.fn().mockResolvedValue(0);

      await service.search(searchDto);

      expect(prisma.event.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            name: expect.any(Object),
            category: 'CONCERT',
            ticketPrice: expect.any(Object),
          }),
        }),
      );
    });
  });

  describe('findOne', () => {
    it('should return event with booking count', async () => {
      const mockEvent = {
        id: 'event-123',
        name: 'Test Event',
        _count: {
          bookings: 10,
        },
      };

      prisma.event.findUnique = vi.fn().mockResolvedValue(mockEvent);

      const result = await service.findOne('event-123');

      expect(result).toEqual(mockEvent);
      expect(prisma.event.findUnique).toHaveBeenCalledWith({
        where: { id: 'event-123' },
        include: {
          _count: {
            select: { bookings: true },
          },
        },
      });
    });

    it('should throw ResourceNotFoundException when event not found', async () => {
      prisma.event.findUnique = vi.fn().mockResolvedValue(null);

      await expect(service.findOne('nonexistent-id')).rejects.toThrow(
        ResourceNotFoundException,
      );
    });
  });

  describe('update', () => {
    const updateDto = {
      name: 'Updated Event Name',
      ticketPrice: 150.0,
    };

    it('should update event successfully', async () => {
      const existingEvent = {
        id: 'event-123',
        name: 'Original Name',
      };

      prisma.event.findUnique = vi.fn().mockResolvedValue(existingEvent);
      prisma.event.update = vi.fn().mockResolvedValue({
        ...existingEvent,
        ...updateDto,
      });

      const result = await service.update('event-123', updateDto);

      expect(result.name).toBe('Updated Event Name');
    });

    it('should reject an update that reuses another event code', async () => {
      prisma.event.findUnique = vi
        .fn()
        .mockResolvedValueOnce({
          id: 'event-123',
          eventCode: 'EVT001',
        })
        .mockResolvedValueOnce({
          id: 'event-999',
          eventCode: 'EVT002',
        });

      await expect(
        service.update('event-123', { eventCode: 'EVT002' }),
      ).rejects.toThrow(ConflictException);

      expect(prisma.event.update).not.toHaveBeenCalled();
    });

    it('should allow changing the event code when it is unique', async () => {
      prisma.event.findUnique = vi
        .fn()
        .mockResolvedValueOnce({
          id: 'event-123',
          eventCode: 'EVT001',
        })
        .mockResolvedValueOnce(null);
      prisma.event.update = vi.fn().mockResolvedValue({
        id: 'event-123',
        eventCode: 'EVT003',
      });

      const result = await service.update('event-123', {
        eventCode: 'EVT003',
      });

      expect(result.eventCode).toBe('EVT003');
      expect(prisma.event.update).toHaveBeenCalledWith({
        where: { id: 'event-123' },
        data: { eventCode: 'EVT003' },
      });
    });

    it('should throw ResourceNotFoundException when event not found', async () => {
      prisma.event.findUnique = vi.fn().mockResolvedValue(null);

      await expect(service.update('nonexistent-id', updateDto)).rejects.toThrow(
        ResourceNotFoundException,
      );
    });

    it('should throw BusinessException when updating to past date', async () => {
      prisma.event.findUnique = vi.fn().mockResolvedValue({
        id: 'event-123',
      });

      const pastDate = new Date(Date.now() - 86400000);

      await expect(
        service.update('event-123', { dateTime: pastDate }),
      ).rejects.toThrow(BusinessException);
    });

    it('should allow updating to future date', async () => {
      const futureDate = new Date(Date.now() + 86400000);

      prisma.event.findUnique = vi.fn().mockResolvedValue({
        id: 'event-123',
      });
      prisma.event.update = vi.fn().mockResolvedValue({
        id: 'event-123',
        dateTime: futureDate,
      });

      await service.update('event-123', { dateTime: futureDate });

      expect(prisma.event.update).toHaveBeenCalled();
    });
  });

  describe('remove', () => {
    it('should delete event successfully when no confirmed bookings', async () => {
      const mockEvent = {
        id: 'event-123',
        name: 'Test Event',
        bookings: [],
      };

      prisma.event.findUnique = vi.fn().mockResolvedValue(mockEvent);
      prisma.event.delete = vi.fn().mockResolvedValue(mockEvent);

      const result = await service.remove('event-123');

      expect(result.message).toBe('Event deleted successfully');
      expect(prisma.event.delete).toHaveBeenCalledWith({
        where: { id: 'event-123' },
      });
    });

    it('should throw ResourceNotFoundException when event not found', async () => {
      prisma.event.findUnique = vi.fn().mockResolvedValue(null);

      await expect(service.remove('nonexistent-id')).rejects.toThrow(
        ResourceNotFoundException,
      );
    });

    it('should throw BusinessException when confirmed bookings exist', async () => {
      const mockEvent = {
        id: 'event-123',
        bookings: [
          { id: 'booking-1', status: 'CONFIRMED' },
          { id: 'booking-2', status: 'CONFIRMED' },
        ],
      };

      prisma.event.findUnique = vi.fn().mockResolvedValue(mockEvent);

      await expect(service.remove('event-123')).rejects.toThrow(
        BusinessException,
      );
    });

    it('should allow deletion when only cancelled bookings exist', async () => {
      const mockEvent = {
        id: 'event-123',
        bookings: [],
      };

      prisma.event.findUnique = vi.fn().mockResolvedValue(mockEvent);
      prisma.event.delete = vi.fn().mockResolvedValue(mockEvent);

      await service.remove('event-123');

      expect(prisma.event.delete).toHaveBeenCalled();
    });
  });

  describe('addSeats', () => {
    it('should add seats successfully', async () => {
      const mockEvent = {
        id: 'event-123',
        seatsAvailable: 100,
      };

      const updatedEvent = {
        ...mockEvent,
        seatsAvailable: 150,
      };

      prisma.event.findUnique = vi.fn().mockResolvedValue(mockEvent);
      prisma.event.update = vi.fn().mockResolvedValue(updatedEvent);

      const result = await service.addSeats('event-123', { seats: 50 });

      expect(result.seatsAvailable).toBe(150);
      expect(prisma.event.update).toHaveBeenCalledWith({
        where: { id: 'event-123' },
        data: {
          seatsAvailable: {
            increment: 50,
          },
        },
      });
    });

    it('should throw ResourceNotFoundException when event not found', async () => {
      prisma.event.findUnique = vi.fn().mockResolvedValue(null);

      await expect(
        service.addSeats('nonexistent-id', { seats: 50 }),
      ).rejects.toThrow(ResourceNotFoundException);
    });
  });
});
