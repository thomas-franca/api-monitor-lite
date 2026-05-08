import { IsString, MinLength } from 'class-validator';

export class BlockClientDto {
  @IsString()
  @MinLength(4)
  reason: string;
}
