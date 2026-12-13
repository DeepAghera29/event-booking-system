import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateEventDto } from './dto/create-event.dto.js';
import { UpdateEventDto } from './dto/update-event.dto.js';
import { AddSeatsDto } from './dto/add-seats.dto.js';
import { SearchEventsDto } from './dto/search-events.dto.js';
import {
  BusinessException,
  ResourceNotFoundException,
  ConflictException,
} from '../common/exceptions/business.exception.js';
import { Prisma } from '@prisma/client';

@Injectable()
export class EventsService {
  constructor(private prisma: PrismaService) {}

  async create(createEventDto: CreateEventDto) {
    const { eventCode, dateTime, ...rest } = createEventDto;

    // Check if event code already exists
    const existingEvent = await this.prisma.event.findUnique({
      where: { eventCode },
    });

    if (existingEvent) {
      throw new ConflictException(
        `Event with code '${eventCode}' already exists`,
      );
    }

    // Validate event date is in the future
    const eventDate = new Date(dateTime);
    if (eventDate <= new Date()) {
      throw new BusinessException('Event date and time must be in the future');
    }

    // Create event
    return this.prisma.event.create({
      data: {
        eventCode,
        dateTime: eventDate,
        ...rest,
      },
    });
  }

  async findAll(page: number = 1, limit: number = 10) {
    const skip = (page - 1) * limit;

    const [events, total] = await Promise.all([
      this.prisma.event.findMany({
        where: {
          dateTime: {
            gte: new Date(),
          },
        },
        orderBy: {
          dateTime: 'asc',
        },
        skip,
        take: limit,
      }),
      this.prisma.event.count({
        where: {
          dateTime: {
            gte: new Date(),
          },
        },
      }),
    ]);

    return {
      data: events,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async search(searchDto: SearchEventsDto) {
    const {
      name,
      venue,
      category,
      dateFrom,
      dateTo,
      priceMin,
      priceMax,
      page = 1,
      limit = 10,
    } = searchDto;

    const skip = (page - 1) * limit;

    // Build where clause
    const where: Prisma.EventWhereInput = {
      AND: [
        {
          dateTime: {
            gte: new Date(),
          },
        },
      ],
    };

    if (name) {
      where.name = {
        contains: name,
        mode: 'insensitive',
      };
    }

    if (venue) {
      where.venue = {
        contains: venue,
        mode: 'insensitive',
      };
    }

    if (category) {
      where.category = category;
    }

    if (dateFrom || dateTo) {
      if (Array.isArray(where.AND)) {
        where.AND.push({
          dateTime: {
            ...(dateFrom && { gte: new Date(dateFrom) }),
            ...(dateTo && { lte: new Date(dateTo) }),
          },
        });
      }
    }

    if (priceMin !== undefined || priceMax !== undefined) {
      where.ticketPrice = {
        ...(priceMin !== undefined && { gte: priceMin }),
        ...(priceMax !== undefined && { lte: priceMax }),
      };
    }

    const [events, total] = await Promise.all([
      this.prisma.event.findMany({
        where,
        orderBy: {
          dateTime: 'asc',
        },
        skip,
        take: limit,
      }),
      this.prisma.event.count({ where }),
    ]);

    return {
      data: events,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(id: string) {
    const event = await this.prisma.event.findUnique({
      where: { id },
      include: {
        _count: {
          select: { bookings: true },
        },
      },
    });

    if (!event) {
      throw new ResourceNotFoundException('Event', id);
    }

    return event;
  }

  async update(id: string, updateEventDto: UpdateEventDto) {
    // Check if event exists
    const event = await this.prisma.event.findUnique({
      where: { id },
    });

    if (!event) {
      throw new ResourceNotFoundException('Event', id);
    }

    // An event code must stay unique across the whole catalogue, including
    // when it is changed through an update.
    if (updateEventDto.eventCode && updateEventDto.eventCode !== event.eventCode) {
      const eventWithSameCode = await this.prisma.event.findUnique({
        where: { eventCode: updateEventDto.eventCode },
      });

      if (eventWithSameCode) {
        throw new ConflictException(
          `Event with code '${updateEventDto.eventCode}' already exists`,
        );
      }
    }

    // If updating dateTime, validate it's in the future
    if (updateEventDto.dateTime) {
      const newDate = new Date(updateEventDto.dateTime);
      if (newDate <= new Date()) {
        throw new BusinessException('Event date and time must be in the future');
      }
    }

    try {
      // Update event
      return await this.prisma.event.update({
        where: { id },
        data: {
          ...updateEventDto,
          ...(updateEventDto.dateTime && {
            dateTime: new Date(updateEventDto.dateTime),
          }),
        },
      });
    } catch (error) {
      // Handles the race where another request inserts the same code between
      // the check above and this write.
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException(
          `Event with code '${updateEventDto.eventCode}' already exists`,
        );
      }
      throw error;
    }
  }

  async remove(id: string) {
    // Check if event exists
    const event = await this.prisma.event.findUnique({
      where: { id },
      include: {
        bookings: {
          where: {
            status: 'CONFIRMED',
          },
        },
      },
    });

    if (!event) {
      throw new ResourceNotFoundException('Event', id);
    }

    // Check if there are confirmed bookings
    if (event.bookings.length > 0) {
      throw new BusinessException(
        'Cannot delete event with confirmed bookings. Cancel all bookings first.',
      );
    }

    // Delete event
    await this.prisma.event.delete({
      where: { id },
    });

    return { message: 'Event deleted successfully' };
  }

  async addSeats(id: string, addSeatsDto: AddSeatsDto) {
    const { seats } = addSeatsDto;

    // Check if event exists
    const event = await this.prisma.event.findUnique({
      where: { id },
    });

    if (!event) {
      throw new ResourceNotFoundException('Event', id);
    }

    // Add seats
    const updatedEvent = await this.prisma.event.update({
      where: { id },
      data: {
        seatsAvailable: {
          increment: seats,
        },
      },
    });

    return updatedEvent;
  }

  async getAnalytics() {
    // Get total bookings
    const totalBookings = await this.prisma.booking.count({
      where: {
        status: 'CONFIRMED',
      },
    });

    // Get total revenue
    const bookings = await this.prisma.booking.findMany({
      where: {
        status: 'CONFIRMED',
      },
      select: {
        totalPrice: true,
      },
    });
    const totalRevenue = bookings.reduce((sum, b) => sum + Number(b.totalPrice), 0);

    // Get popular events (top 5 by booking count)
    const popularEvents = await this.prisma.event.findMany({
      select: {
        id: true,
        name: true,
        venue: true,
        category: true,
        dateTime: true,
        ticketPrice: true,
        _count: {
          select: {
            bookings: {
              where: {
                status: 'CONFIRMED',
              },
            },
          },
        },
      },
      orderBy: {
        bookings: {
          _count: 'desc',
        },
      },
      take: 5,
    });

    // Get bookings by category
    const bookingsByCategory = await this.prisma.booking.groupBy({
      by: ['eventId'],
      where: {
        status: 'CONFIRMED',
      },
      _count: {
        _all: true,
      },
    });

    const eventIds = bookingsByCategory.map(b => b.eventId);
    const events = await this.prisma.event.findMany({
      where: {
        id: {
          in: eventIds,
        },
      },
      select: {
        id: true,
        category: true,
      },
    });

    const categoryMap = new Map(events.map(e => [e.id, e.category]));
    const categoryStats: Record<string, number> = {};
    
    bookingsByCategory.forEach(booking => {
      const category = categoryMap.get(booking.eventId);
      if (category) {
        categoryStats[category] = (categoryStats[category] || 0) + booking._count._all;
      }
    });

    // Get recent bookings trend (last 7 days)
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const recentBookings = await this.prisma.booking.findMany({
      where: {
        status: 'CONFIRMED',
        bookedAt: {
          gte: sevenDaysAgo,
        },
      },
      select: {
        bookedAt: true,
      },
      orderBy: {
        bookedAt: 'asc',
      },
    });

    // Group by date
    const bookingsByDate: Record<string, number> = {};
    recentBookings.forEach(booking => {
      const date = booking.bookedAt.toISOString().split('T')[0];
      bookingsByDate[date] = (bookingsByDate[date] || 0) + 1;
    });

    return {
      totalBookings,
      totalRevenue,
      popularEvents: popularEvents.map(event => ({
        ...event,
        bookingCount: event._count.bookings,
        _count: undefined,
      })),
      bookingsByCategory: Object.entries(categoryStats).map(([category, count]) => ({
        category,
        count,
      })),
      bookingsTrend: Object.entries(bookingsByDate).map(([date, count]) => ({
        date,
        count,
      })),
    };
  }

  async getRecommendations(userId: string) {
    // Get user's booking history
    const userBookings = await this.prisma.booking.findMany({
      where: {
        userId,
        status: 'CONFIRMED',
      },
      include: {
        event: {
          select: {
            category: true,
          },
        },
      },
    });

    if (userBookings.length === 0) {
      // No booking history, return popular upcoming events
      const popularEvents = await this.prisma.event.findMany({
        where: {
          dateTime: {
            gte: new Date(),
          },
        },
        orderBy: {
          bookings: {
            _count: 'desc',
          },
        },
        take: 5,
      });
      return { recommendations: popularEvents, reason: 'Popular events' };
    }

    // Find most booked category by user
    const categoryCount: Record<string, number> = {};
    userBookings.forEach(booking => {
      const category = booking.event.category;
      categoryCount[category] = (categoryCount[category] || 0) + 1;
    });

    const favoriteCategory = Object.entries(categoryCount).sort((a, b) => b[1] - a[1])[0][0];

    // Get upcoming events in favorite category
    const recommendations = await this.prisma.event.findMany({
      where: {
        category: favoriteCategory as any, // Cast from string to EventCategory
        dateTime: {
          gte: new Date(),
        },
        // Exclude events user already booked
        NOT: {
          bookings: {
            some: {
              userId,
              status: 'CONFIRMED',
            },
          },
        },
      },
      orderBy: [
        {
          bookings: {
            _count: 'desc',
          },
        },
        {
          dateTime: 'asc',
        },
      ],
      take: 5,
    });

    return {
      recommendations,
      reason: `Based on your interest in ${favoriteCategory}`,
      favoriteCategory,
    };
  }
}
