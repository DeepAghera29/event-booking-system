import { Module } from '@nestjs/common';
import { BookingsService } from './bookings.service.js';
import { BookingsController } from './bookings.controller.js';

@Module({
  controllers: [BookingsController],
  providers: [BookingsService],
  exports: [BookingsService], // Export for use in EventsModule
})
export class BookingsModule {}
