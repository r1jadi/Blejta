import { IsIn, IsOptional } from 'class-validator';
import { ROLES, type Role } from '../../auth/auth.types';
import { RegisterDto } from '../../auth/dto/register.dto';

export class CreateUserDto extends RegisterDto {
  @IsOptional()
  @IsIn(ROLES)
  role?: Role;
}
