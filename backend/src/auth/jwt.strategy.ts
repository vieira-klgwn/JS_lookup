// ============================================================================
// JWT STRATEGY — used to PROTECT routes with @UseGuards(JwtAuthGuard).
// ============================================================================
// How it works:
//   1) Client sends `Authorization: Bearer <accessToken>`
//   2) JwtAuthGuard activates this strategy
//   3) passport-jwt verifies the signature using JWT_ACCESS_SECRET
//   4) If valid, validate() runs and we attach the user payload to req.user
//   5) Our controller method can now read req.user.userId / req.user.role
// ============================================================================
import { ExtractJwt, Strategy } from 'passport-jwt';
import { PassportStrategy } from '@nestjs/passport';
import { Injectable } from '@nestjs/common';
import { jwtConstants } from './constants';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor() {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: jwtConstants.accessSecret,
    });
  }

  // Whatever this returns becomes req.user inside controllers.
  async validate(payload: { sub: number; email: string; role: string }) {
    return {
      userId: payload.sub,
      email: payload.email,
      role: payload.role,
    };
  }
}
