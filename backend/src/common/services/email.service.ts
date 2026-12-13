import { Injectable, Logger } from '@nestjs/common';

export interface BookingConfirmationEmail {
  to: string;
  userName: string;
  eventName: string;
  eventVenue: string;
  eventDateTime: Date;
  tickets: number;
  totalPrice: number;
  bookingId: string;
  qrCode?: string;
}

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);

  /**
   * Mock email service - logs email details instead of actually sending
   * In production, integrate with SendGrid, AWS SES, or similar
   */
  async sendBookingConfirmation(data: BookingConfirmationEmail): Promise<void> {
    // Simulate email sending delay
    await new Promise((resolve) => setTimeout(resolve, 100));

    // Log the "sent" email
    this.logger.log('📧 [MOCK EMAIL] Booking Confirmation Sent');
    this.logger.log(`To: ${data.to}`);
    this.logger.log(`Subject: Booking Confirmed - ${data.eventName}`);
    this.logger.log(`Booking ID: ${data.bookingId}`);
    this.logger.log(`Event: ${data.eventName} at ${data.eventVenue}`);
    this.logger.log(`Tickets: ${data.tickets} x $${data.totalPrice / data.tickets}`);
    this.logger.log(`Total: $${data.totalPrice}`);
    this.logger.log('---');

    // In production, replace with actual email sending:
    /*
    await this.mailerService.sendMail({
      to: data.to,
      subject: `Booking Confirmed - ${data.eventName}`,
      template: 'booking-confirmation',
      context: data,
    });
    */
  }

  async sendCancellationConfirmation(
    to: string,
    userName: string,
    eventName: string,
    bookingId: string,
  ): Promise<void> {
    await new Promise((resolve) => setTimeout(resolve, 100));

    this.logger.log('📧 [MOCK EMAIL] Cancellation Confirmation Sent');
    this.logger.log(`To: ${to}`);
    this.logger.log(`Subject: Booking Cancelled - ${eventName}`);
    this.logger.log(`Booking ID: ${bookingId}`);
    this.logger.log('---');
  }
}
