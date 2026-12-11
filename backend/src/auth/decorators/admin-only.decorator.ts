import { applyDecorators, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../guards/jwt-auth.guard';
import { RolesGuard } from '../guards/roles.guard';
import { Roles } from './roles.decorator';

/** Shorthand for: authenticated and role === 'admin'. */
export const AdminOnly = () => applyDecorators(Roles(['admin']), UseGuards(JwtAuthGuard, RolesGuard));
