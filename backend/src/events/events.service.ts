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

    // If updating dateTime, validate it's in the future
    if (updateEventDto.dateTime) {
      const newDate = new Date(updateEventDto.dateTime);
      if (newDate <= new Date()) {
        throw new BusinessException('Event date and time must be in the future');
      }
    }

    // Update event
    return this.prisma.event.update({
      where: { id },
      data: {
        ...updateEventDto,
        ...(updateEventDto.dateTime && {
          dateTime: new Date(updateEventDto.dateTime),
        }),
      },
    });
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
}
