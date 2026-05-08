import { IsEmail, IsString } from 'class-validator';

export class RootLoginDto {
  @IsEmail()
  email: string;

  @IsString()
  password: string;
}
