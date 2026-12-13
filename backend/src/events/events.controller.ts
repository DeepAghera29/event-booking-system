import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Put,
  Param,
  Delete,
  Query,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { EventsService } from './events.service.js';
import { CreateEventDto } from './dto/create-event.dto.js';
import { UpdateEventDto } from './dto/update-event.dto.js';
import { AddSeatsDto } from './dto/add-seats.dto.js';
import { SearchEventsDto } from './dto/search-events.dto.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { UserRole } from '@prisma/client';
import { Public } from '../common/decorators/public.decorator.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import type { CurrentUserData } from '../common/decorators/current-user.decorator.js';
import { BookingsService } from '../bookings/bookings.service.js';

@Controller('events')
export class EventsController {
  constructor(
    private readonly eventsService: EventsService,
    private readonly bookingsService: BookingsService,
  ) {}

  @Post()
  @Roles(UserRole.ADMIN)
  @HttpCode(HttpStatus.CREATED)
  create(@Body() createEventDto: CreateEventDto) {
    return this.eventsService.create(createEventDto);
  }

  @Get()
  @Public()
  findAll(@Query('page') page?: string, @Query('limit') limit?: string) {
    const pageNum = page ? parseInt(page, 10) : 1;
    const limitNum = limit ? parseInt(limit, 10) : 10;
    return this.eventsService.findAll(pageNum, limitNum);
  }

  @Get('search')
  @Public()
  search(@Query() searchDto: SearchEventsDto) {
    return this.eventsService.search(searchDto);
  }

  @Get('analytics')
  @Roles(UserRole.ADMIN)
  getAnalytics() {
    return this.eventsService.getAnalytics();
  }

  @Get('recommendations')
  getRecommendations(@CurrentUser() user: CurrentUserData) {
    return this.eventsService.getRecommendations(user.userId);
  }

  @Get(':id')
  @Public()
  findOne(@Param('id') id: string) {
    return this.eventsService.findOne(id);
  }

  // The assessment specifies PUT for event updates. PATCH remains as an
  // alias so existing clients keep working.
  @Put(':id')
  @Roles(UserRole.ADMIN)
  update(@Param('id') id: string, @Body() updateEventDto: UpdateEventDto) {
    return this.eventsService.update(id, updateEventDto);
  }

  @Patch(':id')
  @Roles(UserRole.ADMIN)
  patch(@Param('id') id: string, @Body() updateEventDto: UpdateEventDto) {
    return this.eventsService.update(id, updateEventDto);
  }

  @Delete(':id')
  @Roles(UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  remove(@Param('id') id: string) {
    return this.eventsService.remove(id);
  }

  @Post(':id/add-seats')
  @Roles(UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  addSeats(@Param('id') id: string, @Body() addSeatsDto: AddSeatsDto) {
    return this.eventsService.addSeats(id, addSeatsDto);
  }

  // PDF-compliant route: POST /api/events/:id/book
  // Delegates to bookings service while maintaining RESTful architecture
  @Post(':id/book')
  @HttpCode(HttpStatus.CREATED)
  bookEvent(
    @Param('id') id: string,
    @Body() body: { tickets: number },
    @CurrentUser() user: CurrentUserData,
  ) {
    return this.bookingsService.create(id, user.userId, body);
  }
}
