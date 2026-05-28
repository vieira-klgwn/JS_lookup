// ============================================================================
// JWT-REFRESH STRATEGY — separate strategy ONLY used at /auth/refresh.
// ============================================================================
// WHY a SECOND strategy?
//   * Access tokens are short (15m) and used everywhere.
//   * Refresh tokens are long (7d) and ONLY used to get a new access token.
//   * They are signed with DIFFERENT secrets so a leaked access token can
//     never be used as a refresh token (and vice versa).
//
// HOW it works:
//   1) Client sends `Authorization: Bearer <REFRESH_TOKEN>` to /auth/refresh
//   2) This strategy verifies it with JWT_REFRESH_SECRET
//   3) validate() attaches the payload AND the raw token to req.user so the
//      controller can also compare it with the hashed copy in the DB.
// ============================================================================
import { ExtractJwt, Strategy } from 'passport-jwt';
import { PassportStrategy } from '@nestjs/passport';
import { Injectable } from '@nestjs/common';
import type { Request } from 'express';
import { jwtConstants } from './constants';

@Injectable()
export class JwtRefreshStrategy extends PassportStrategy(Strategy, 'jwt-refresh') {
  constructor() {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: jwtConstants.refreshSecret,
      passReqToCallback: true, // we want access to the raw request
    });
  }

  async validate(req: Request, payload: { sub: number; email: string; role: string }) {
    // Pull the raw token from the header so we can compare it to the hashed
    // one we stored in the DB (rotation check inside auth.service.ts).
    const authHeader = req.get('authorization') ?? '';
    const refreshToken = authHeader.replace('Bearer ', '').trim();

    return {
      userId: payload.sub,
      email: payload.email,
      role: payload.role,
      refreshToken,
    };
  }
}
