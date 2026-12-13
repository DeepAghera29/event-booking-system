import {
  IsString,
  IsEnum,
  IsDateString,
  IsNumber,
  IsInt,
  IsPositive,
  IsOptional,
  IsNotEmpty,
  Min,
  MaxLength,
  IsUrl,
} from 'class-validator';
import { EventCategory } from '@prisma/client';

export class UpdateEventDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty({ message: 'Event code cannot be empty' })
  @MaxLength(50, { message: 'Event code must not exceed 50 characters' })
  eventCode?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty({ message: 'Event name cannot be empty' })
  @MaxLength(200, { message: 'Event name must not exceed 200 characters' })
  name?: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000, { message: 'Description must not exceed 1000 characters' })
  description?: string;

  @IsOptional()
  @IsString()
  @IsUrl({}, { message: 'Invalid image URL' })
  imageUrl?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty({ message: 'Venue cannot be empty' })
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
  @IsInt({ message: 'Seats available must be a whole number' })
  @Min(0, { message: 'Seats available cannot be negative' })
  seatsAvailable?: number;
}
