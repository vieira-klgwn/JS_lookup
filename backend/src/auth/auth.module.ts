// ============================================================================
// AUTH MODULE — wires together everything in the auth folder.
// ============================================================================
// Imports:
//   PassportModule  — registers Passport so strategies can plug in
//   JwtModule       — gives us JwtService used by AuthService
//   MailModule      — for sending password-reset emails
// Providers:
//   AuthService, LocalStrategy, JwtStrategy, JwtRefreshStrategy
// ============================================================================
import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { LocalStrategy } from './local.strategy';
import { JwtStrategy } from './jwt.strategy';
import { JwtRefreshStrategy } from './jwt-refresh.strategy';
import { MailModule } from '../mail/mail.module';

@Module({
  imports: [
    PassportModule,
    // JwtModule is "empty" here because we pass the secret/options manually
    // inside auth.service.ts when calling signAsync(). This is the cleanest
    // way to support TWO different secrets (access vs refresh).
    JwtModule.register({}),
    MailModule,
  ],
  controllers: [AuthController],
  providers: [AuthService, LocalStrategy, JwtStrategy, JwtRefreshStrategy],
})
export class AuthModule {}
