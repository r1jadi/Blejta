import { Transform } from 'class-transformer';
import { IsEmail, IsOptional, IsString, MaxLength, MinLength, ValidateIf } from 'class-validator';
import { normalizeEmail } from '../../common/transforms';
import { PASSWORD_MESSAGE, PASSWORD_MIN } from './register.dto';

export class UpdateProfileDto {
  @IsOptional()
  @Transform(normalizeEmail)
  @IsEmail()
  email?: string;

  @IsOptional()
  @IsString()
  @MinLength(PASSWORD_MIN, { message: PASSWORD_MESSAGE })
  @MaxLength(72)
  newPassword?: string;

  @ValidateIf((o) => !!o.newPassword)
  @IsString()
  confirmPassword?: string;

  @IsString()
  @MinLength(1)
  currentPassword: string;
}
