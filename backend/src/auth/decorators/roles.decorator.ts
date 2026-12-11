import { Reflector } from '@nestjs/core';
import type { Role } from '../auth.types';

/**
 * Restrict a route or controller to the given roles. Use together with RolesGuard.
 * Created with Reflector.createDecorator so the guard reads it by reference
 * (the old SetMetadata('roles') version was looked up under the wrong key, so it never ran).
 */
export const Roles = Reflector.createDecorator<Role[]>();
