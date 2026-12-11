import { IsNumber, Min } from 'class-validator';

export class AddSeatsDto {
  @IsNumber({}, { message: 'Seats must be a number' })
  @Min(1, { message: 'Must add at least 1 seat' })
  seats: number;
}
