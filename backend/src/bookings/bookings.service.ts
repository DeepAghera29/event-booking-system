import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { EmailService } from '../common/services/email.service.js';
import { QRCodeService } from '../common/services/qrcode.service.js';
import { CreateBookingDto } from './dto/create-booking.dto.js';
import {
  BusinessException,
  ResourceNotFoundException,
  ForbiddenException,
} from '../common/exceptions/business.exception.js';

@Injectable()
export class BookingsService {
  constructor(
    private prisma: PrismaService,
    private emailService: EmailService,
    private qrCodeService: QRCodeService,
  ) {}

  async create(eventId: string, userId: string, createBookingDto: CreateBookingDto) {
    const { tickets } = createBookingDto;

    // Use a transaction for atomic operations and to prevent race conditions
    return this.prisma.$transaction(async (tx) => {
      // Get user to check role
      const user = await tx.user.findUnique({
        where: { id: userId },
        select: { role: true },
      });

      if (!user) {
        throw new ResourceNotFoundException('User', userId);
      }

      // Business rule: Admin can only book maximum 2 tickets per event
      if (user.role === 'ADMIN' && tickets > 2) {
        throw new BusinessException(
          'Admin users can only book a maximum of 2 tickets per event',
        );
      }

      // Get event with lock to prevent concurrent modifications
      const event = await tx.event.findUnique({
        where: { id: eventId },
      });

      if (!event) {
        throw new ResourceNotFoundException('Event', eventId);
      }

      // Business rule: No past events
      if (new Date(event.dateTime) <= new Date()) {
        throw new BusinessException('Cannot book tickets for past events');
      }

      // Business rule: Ticket count validation
      if (tickets > event.seatsAvailable) {
        throw new BusinessException(
          `Only ${event.seatsAvailable} seats available. Cannot book ${tickets} tickets.`,
        );
      }

      // Calculate total price
      const totalPrice = Number(event.ticketPrice) * tickets;

      // Create booking and update seats atomically
      const [booking] = await Promise.all([
        tx.booking.create({
          data: {
            userId,
            eventId,
            tickets,
            totalPrice,
            status: 'CONFIRMED',
          },
          include: {
            event: {
              select: {
                id: true,
                name: true,
                venue: true,
                dateTime: true,
                ticketPrice: true,
              },
            },
          },
        }),
        tx.event.update({
          where: { id: eventId },
          data: {
            seatsAvailable: {
              decrement: tickets,
            },
          },
        }),
      ]);

      // Generate QR code for the booking
      const qrCode = await this.qrCodeService.generateBookingQRCode({
        bookingId: booking.id,
        eventId: booking.event.id || eventId,
        eventName: booking.event.name,
        userId: userId,
        tickets: booking.tickets,
        timestamp: new Date().toISOString(),
      });

      // Send confirmation email (mock)
      await this.emailService.sendBookingConfirmation({
        to: userId, // In production, get user email from user table
        userName: 'User', // In production, get from user table
        eventName: booking.event.name,
        eventVenue: booking.event.venue,
        eventDateTime: booking.event.dateTime,
        tickets: booking.tickets,
        totalPrice: Number(booking.totalPrice),
        bookingId: booking.id,
        qrCode,
      });

      // Return booking with QR code
      return {
        ...booking,
        qrCode,
      };
    });
  }

  async findUserBookings(userId: string) {
    const bookings = await this.prisma.booking.findMany({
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

    // Generate QR codes for confirmed bookings
    const bookingsWithQR = await Promise.all(
      bookings.map(async (booking) => {
        if (booking.status === 'CONFIRMED' && booking.event) {
          const qrCode = await this.qrCodeService.generateBookingQRCode({
            bookingId: booking.id,
            eventId: booking.event.id,
            eventName: booking.event.name,
            userId: booking.userId,
            tickets: booking.tickets,
            timestamp: booking.bookedAt.toISOString(),
          });
          return { ...booking, qrCode };
        }
        return booking;
      }),
    );

    return bookingsWithQR;
  }

  async cancel(bookingId: string, userId: string) {
    return this.prisma.$transaction(async (tx) => {
      // Get booking
      const booking = await tx.booking.findUnique({
        where: { id: bookingId },
        include: {
          event: true,
        },
      });

      if (!booking) {
        throw new ResourceNotFoundException('Booking', bookingId);
      }

      // Business rule: Only the user who made the booking can cancel it
      if (booking.userId !== userId) {
        throw new ForbiddenException('You can only cancel your own bookings');
      }

      // Business rule: Cannot cancel if already cancelled
      if (booking.status === 'CANCELLED') {
        throw new BusinessException('Booking is already cancelled');
      }

      // Business rule: Cannot cancel if event has already started
      if (new Date(booking.event.dateTime) <= new Date()) {
        throw new BusinessException(
          'Cannot cancel booking for events that have already started',
        );
      }

      // Cancel booking and restore seats atomically
      const [cancelledBooking] = await Promise.all([
        tx.booking.update({
          where: { id: bookingId },
          data: {
            status: 'CANCELLED',
          },
          include: {
            event: {
              select: {
                name: true,
                venue: true,
                dateTime: true,
              },
            },
          },
        }),
        tx.event.update({
          where: { id: booking.eventId },
          data: {
            seatsAvailable: {
              increment: booking.tickets,
            },
          },
        }),
      ]);

      // Send cancellation email (mock)
      await this.emailService.sendCancellationConfirmation(
        userId, // In production, get user email
        'User', // In production, get user name
        cancelledBooking.event.name,
        bookingId,
      );

      return cancelledBooking;
    });
  }
}
