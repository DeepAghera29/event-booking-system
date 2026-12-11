import {
  IsString,
  IsEnum,
  IsDateString,
  IsNumber,
  IsPositive,
  IsOptional,
  Min,
  MaxLength,
} from 'class-validator';
import { EventCategory } from '@prisma/client';

export class UpdateEventDto {
  @IsOptional()
  @IsString()
  @MaxLength(200, { message: 'Event name must not exceed 200 characters' })
  name?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200, { message: 'Venue must not exceed 200 characters' })
  venue?: string;

  @IsOptional()
  @IsEnum(EventCategory, { message: 'Invalid event category' })
  category?: EventCategory;

  @IsOptional()
  @IsDateString({}, { message: 'Invalid date and time format' })
  dateTime?: string;

  @IsOptional()
  @IsNumber({}, { message: 'Ticket price must be a number' })
  @IsPositive({ message: 'Ticket price must be positive' })
  ticketPrice?: number;

  @IsOptional()
  @IsNumber({}, { message: 'Seats available must be a number' })
  @Min(0, { message: 'Seats available cannot be negative' })
  seatsAvailable?: number;
}
