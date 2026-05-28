// ============================================================================
// @Roles(...roles) DECORATOR — attaches metadata to a route saying "only
// these roles are allowed". RolesGuard reads this metadata and decides.
// ============================================================================
// Usage on a controller method:
//
//   @UseGuards(JwtAuthGuard, RolesGuard)
//   @Roles('ADMIN')
//   @Delete(':id')
//   remove(@Param('id') id: string) { ... }
//
// To allow multiple roles:  @Roles('ADMIN', 'MANAGER')
// ============================================================================
import { SetMetadata } from '@nestjs/common';
import { Role } from '../generated/prisma/enums';

export const ROLES_KEY = 'roles';
export const Roles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles);
