import { IsHexadecimal, IsString, Length, MaxLength, MinLength } from 'class-validator';
import { PASSWORD_MESSAGE, PASSWORD_MIN } from './register.dto';

export class ResetPasswordDto {
  @IsHexadecimal()
  @Length(64, 64)
  token: string;

  @IsString()
  @MinLength(PASSWORD_MIN, { message: PASSWORD_MESSAGE })
  @MaxLength(72)
  password: string;
}
