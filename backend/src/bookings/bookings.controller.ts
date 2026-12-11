import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { BookingsService } from './bookings.service.js';
import { CreateBookingDto } from './dto/create-booking.dto.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import type { CurrentUserData } from '../common/decorators/current-user.decorator.js';

@Controller('bookings')
export class BookingsController {
  constructor(private readonly bookingsService: BookingsService) {}

  @Post('events/:eventId/book')
  @HttpCode(HttpStatus.CREATED)
  create(
    @Param('eventId') eventId: string,
    @CurrentUser() user: CurrentUserData,
    @Body() createBookingDto: CreateBookingDto,
  ) {
    return this.bookingsService.create(eventId, user.userId, createBookingDto);
  }

  @Get('me')
  @HttpCode(HttpStatus.OK)
  findMyBookings(@CurrentUser() user: CurrentUserData) {
    return this.bookingsService.findUserBookings(user.userId);
  }

  @Post(':id/cancel')
  @HttpCode(HttpStatus.OK)
  cancel(@Param('id') id: string, @CurrentUser() user: CurrentUserData) {
    return this.bookingsService.cancel(id, user.userId);
  }
}
