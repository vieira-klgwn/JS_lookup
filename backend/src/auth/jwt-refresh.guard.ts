import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

// Used ONLY on /auth/refresh. Activates JwtRefreshStrategy.
@Injectable()
export class JwtRefreshGuard extends AuthGuard('jwt-refresh') {}
