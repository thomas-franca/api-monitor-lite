import { IsEmail, IsString, MinLength } from 'class-validator';

export class CreateClientDto {
  @IsString()
  @MinLength(2)
  legalName: string;

  @IsString()
  @MinLength(5)
  document: string;

  @IsEmail()
  ownerEmail: string;

  @IsEmail()
  repeatOwnerEmail: string;
}
