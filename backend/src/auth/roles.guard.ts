// ============================================================================
// ROLES GUARD — runs AFTER JwtAuthGuard. Checks if the user's role is in the
// list set by @Roles(...). Without @Roles() this guard always allows.
// ============================================================================
// Always pair it with JwtAuthGuard so we know req.user is populated:
//
//   @UseGuards(JwtAuthGuard, RolesGuard)
//   @Roles('ADMIN')
// ============================================================================
import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from './roles.decorator';
import { Role } from '../generated/prisma/enums';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    // Read the roles set by @Roles() on the handler or controller.
    const requiredRoles = this.reflector.getAllAndOverride<Role[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    // No @Roles() declared -> any authenticated user can pass.
    if (!requiredRoles || requiredRoles.length === 0) return true;

    const { user } = context.switchToHttp().getRequest();
    if (!user) throw new ForbiddenException('No user on request');

    const allowed = requiredRoles.includes(user.role);
    if (!allowed) {
      throw new ForbiddenException(
        `Forbidden. Required role: ${requiredRoles.join(' | ')}`,
      );
    }
    return true;
  }
}
