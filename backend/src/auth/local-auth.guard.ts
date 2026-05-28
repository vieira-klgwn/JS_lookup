import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

// Use on /auth/login. Activates LocalStrategy (above).
@Injectable()
export class LocalAuthGuard extends AuthGuard('local') {}
