import { Injectable } from '@nestjs/common';
import * as QRCode from 'qrcode';

export interface BookingQRData {
  bookingId: string;
  eventId: string;
  eventName: string;
  userId: string;
  tickets: number;
  timestamp: string;
}

@Injectable()
export class QRCodeService {
  /**
   * Generate QR code for booking verification
   * Returns base64 encoded PNG image
   */
  async generateBookingQRCode(data: BookingQRData): Promise<string> {
    // Create a verification payload
    const payload = JSON.stringify({
      type: 'EVENT_BOOKING',
      bookingId: data.bookingId,
      eventId: data.eventId,
      eventName: data.eventName,
      userId: data.userId,
      tickets: data.tickets,
      timestamp: data.timestamp,
      // In production, add signature/hash for security
      signature: this.generateSignature(data),
    });

    // Generate QR code as base64 PNG
    const qrCodeDataUrl = await QRCode.toDataURL(payload, {
      errorCorrectionLevel: 'M',
      type: 'image/png',
      width: 300,
      margin: 2,
      color: {
        dark: '#000000',
        light: '#FFFFFF',
      },
    });

    return qrCodeDataUrl;
  }

  /**
   * Verify QR code data
   * Returns parsed booking data if valid
   */
  async verifyQRCode(qrCodeData: string): Promise<BookingQRData | null> {
    try {
      const parsed = JSON.parse(qrCodeData);

      if (parsed.type !== 'EVENT_BOOKING') {
        return null;
      }

      // In production, verify signature
      const isValid = this.verifySignature(parsed);
      if (!isValid) {
        return null;
      }

      return {
        bookingId: parsed.bookingId,
        eventId: parsed.eventId,
        eventName: parsed.eventName,
        userId: parsed.userId,
        tickets: parsed.tickets,
        timestamp: parsed.timestamp,
      };
    } catch {
      return null;
    }
  }

  /**
   * Generate signature for QR code data
   * In production, use proper HMAC or JWT
   */
  private generateSignature(data: BookingQRData): string {
    // Mock signature - in production use crypto.createHmac
    const payload = `${data.bookingId}-${data.eventId}-${data.timestamp}`;
    return Buffer.from(payload).toString('base64');
  }

  /**
   * Verify QR code signature
   */
  private verifySignature(parsed: any): boolean {
    // Mock verification - always return true for demo
    // In production, verify HMAC signature
    return !!parsed.signature;
  }
}
