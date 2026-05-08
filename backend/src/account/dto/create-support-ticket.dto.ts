import { IsString, MinLength } from 'class-validator';

export class CreateSupportTicketDto {
  @IsString()
  @MinLength(4)
  subject: string;

  @IsString()
  @MinLength(10)
  message: string;
}
