// ============================================================================
// LOCAL STRATEGY — used ONLY at the /auth/login endpoint.
// ============================================================================
// Passport flow:
//   1) Client sends { email, password } to /auth/login
//   2) LocalAuthGuard activates Passport-Local
//   3) Passport-Local calls validate(email, password) below
//   4) If we return a user, Passport attaches it to req.user
//   5) The controller method then runs and we can issue JWTs
// ============================================================================
import { Strategy } from 'passport-local';
import { PassportStrategy } from '@nestjs/passport';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { AuthService } from './auth.service';

@Injectable()
export class LocalStrategy extends PassportStrategy(Strategy) {
  constructor(private authService: AuthService) {
    // By default passport-local expects fields called "username" + "password".
    // We tell it to use "email" instead so our DTO matches.
    super({ usernameField: 'email' });
  }

  async validate(email: string, password: string): Promise<any> {
    const user = await this.authService.validateUser(email, password);
    if (!user) {
      throw new UnauthorizedException('Invalid email or password');
    }
    return user;
  }
}
