import { IsNumber, Min, IsInt } from 'class-validator';

export class CreateBookingDto {
  @IsNumber({}, { message: 'Tickets must be a number' })
  @IsInt({ message: 'Tickets must be a whole number' })
  @Min(1, { message: 'At least 1 ticket is required' })
  tickets: number;
}
