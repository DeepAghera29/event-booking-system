import {
  IsString,
  IsNotEmpty,
  IsEnum,
  IsDateString,
  IsNumber,
  IsInt,
  IsPositive,
  Min,
  MaxLength,
  IsOptional,
  IsUrl,
} from 'class-validator';
import { EventCategory } from '@prisma/client';

export class CreateEventDto {
  @IsString()
  @IsNotEmpty({ message: 'Event code is required' })
  @MaxLength(50, { message: 'Event code must not exceed 50 characters' })
  eventCode: string;

  @IsString()
  @IsNotEmpty({ message: 'Event name is required' })
  @MaxLength(200, { message: 'Event name must not exceed 200 characters' })
  name: string;

  @IsString()
  @IsOptional()
  @MaxLength(1000, { message: 'Description must not exceed 1000 characters' })
  description?: string;

  @IsString()
  @IsOptional()
  @IsUrl({}, { message: 'Invalid image URL' })
  imageUrl?: string;

  @IsString()
  @IsNotEmpty({ message: 'Venue is required' })
  @MaxLength(200, { message: 'Venue must not exceed 200 characters' })
  venue: string;

  @IsEnum(EventCategory, { message: 'Invalid event category' })
  @IsNotEmpty({ message: 'Category is required' })
  category: EventCategory;

  @IsDateString({}, { message: 'Invalid date and time format' })
  @IsNotEmpty({ message: 'Date and time is required' })
  dateTime: string;

  @IsNumber({}, { message: 'Ticket price must be a number' })
  @IsPositive({ message: 'Ticket price must be positive' })
  ticketPrice: number;

  @IsInt({ message: 'Seats available must be a whole number' })
  @Min(1, { message: 'At least 1 seat is required' })
  seatsAvailable: number;
}
