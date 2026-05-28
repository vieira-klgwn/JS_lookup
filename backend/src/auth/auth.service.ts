// ============================================================================
// AUTH SERVICE — all authentication LOGIC lives here (the controller only
// receives HTTP requests and delegates everything to this service).
// ============================================================================
// CONTENTS:
//   * validateUser()        used by passport-local
//   * register()            create user (default role = USER) + return tokens
//   * login()               build tokens for an already-validated user
//   * logout()              clears the refresh token in DB
//   * refreshTokens()       rotates the access + refresh tokens
//   * forgotPassword()      creates a one-time reset token and emails it
//   * resetPassword()       verifies that token and saves the new password
// ============================================================================
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import * as crypto from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import { MailService } from '../mail/mail.service';
import { RegisterDto } from './dto/register.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { jwtConstants } from './constants';

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
    private mailService: MailService,
  ) {}

  // -------------------------------------------------------------------------
  // Used by passport-local at /auth/login.
  // -------------------------------------------------------------------------
  async validateUser(email: string, password: string) {
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user) return null;
    const ok = await bcrypt.compare(password, user.password);
    if (!ok) return null;
    // Strip the password before returning so it never leaks to the client.
    const { password: _pw, refreshToken: _rt, ...safe } = user;
    return safe;
  }

  // -------------------------------------------------------------------------
  // REGISTER — public endpoint, always sets role = USER (admin is seeded).
  // -------------------------------------------------------------------------
  async register(dto: RegisterDto) {
    const existing = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (existing) throw new ConflictException('Email already in use');

    const hash = await bcrypt.hash(dto.password, 10);
    const user = await this.prisma.user.create({
      data: {
        email: dto.email,
        firstName: dto.firstName,
        lastName: dto.lastName,
        phoneNumber: dto.phoneNumber,
        password: hash,
        // role defaults to USER in the Prisma schema; we don't accept it from
        // the request body so a malicious user cannot make themselves ADMIN.
      },
    });

    return this.issueTokens(user.id, user.email, user.role);
  }

  // -------------------------------------------------------------------------
  // LOGIN — receives the user object that LocalStrategy already validated.
  // -------------------------------------------------------------------------
  async login(user: { id: number; email: string; role: string }) {
    return this.issueTokens(user.id, user.email, user.role);
  }

  // -------------------------------------------------------------------------
  // LOGOUT — clears the refresh token in the DB so it can no longer be used.
  // The access token will simply expire on its own (15m).
  // -------------------------------------------------------------------------
  async logout(userId: number) {
    await this.prisma.user.update({
      where: { id: userId },
      data: { refreshToken: null },
    });
    return { message: 'Logged out' };
  }

  // -------------------------------------------------------------------------
  // REFRESH — exchange a valid refresh token for a brand new pair.
  // -------------------------------------------------------------------------
  // FLOW:
  //   1) JwtRefreshGuard verified the signature & expiry of the refresh JWT.
  //   2) We pull the user from the DB and compare the incoming refresh token
  //      with the HASH we stored at login time.
  //   3) If they match we issue a new access + refresh pair (rotation).
  //   4) If they don't match we deny — the token was stolen or already used.
  // -------------------------------------------------------------------------
  async refreshTokens(userId: number, suppliedRefreshToken: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user || !user.refreshToken) {
      throw new ForbiddenException('Access denied');
    }
    if (hashToken(suppliedRefreshToken) !== user.refreshToken) {
      throw new ForbiddenException('Access denied');
    }
    return this.issueTokens(user.id, user.email, user.role);
  }

  // -------------------------------------------------------------------------
  // FORGOT PASSWORD — generate a random token, save it on the user, email it.
  // -------------------------------------------------------------------------
  // SECURITY NOTE: we always reply with the same generic message even if the
  // email is not registered. This prevents attackers from discovering which
  // emails exist in our system (email-enumeration).
  // -------------------------------------------------------------------------
  async forgotPassword(dto: ForgotPasswordDto) {
    const user = await this.prisma.user.findUnique({ where: { email: dto.email } });

    if (user) {
      const token = crypto.randomBytes(32).toString('hex');     // 64-char random
      const expiry = new Date(Date.now() + 1000 * 60 * 30);     // valid 30 min

      await this.prisma.user.update({
        where: { id: user.id },
        data: { resetToken: token, resetTokenExpiry: expiry },
      });

      const resetUrl = `${process.env.FRONTEND_URL}/reset-password?token=${token}`;
      await this.mailService.sendPasswordReset(user.email, user.firstName, resetUrl);
    }

    return { message: 'If that email exists, a reset link was sent.' };
  }

  // -------------------------------------------------------------------------
  // RESET PASSWORD — verify the token (still valid? not expired?) and save
  // the new (hashed) password. Clear the token so it can't be reused.
  // -------------------------------------------------------------------------
  async resetPassword(dto: ResetPasswordDto) {
    const user = await this.prisma.user.findFirst({
      where: {
        resetToken: dto.token,
        resetTokenExpiry: { gt: new Date() }, // greater than now -> not expired
      },
    });
    if (!user) throw new BadRequestException('Invalid or expired reset token');

    const hash = await bcrypt.hash(dto.newPassword, 10);
    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        password: hash,
        resetToken: null,
        resetTokenExpiry: null,
        refreshToken: null, // also force logout everywhere
      },
    });

    return { message: 'Password updated successfully' };
  }

  // -------------------------------------------------------------------------
  // INTERNAL HELPER — sign access + refresh JWTs and save hashed refresh.
  // -------------------------------------------------------------------------
  private async issueTokens(userId: number, email: string, role: string) {
    // Each token gets its own random `jti` (JWT ID). Without this, two tokens
    // issued in the SAME second for the same user would be byte-identical
    // (same payload + same secret + same iat second). That would break
    // refresh-token rotation. With jti they are guaranteed unique.
    const payload = { sub: userId, email, role };

    const accessToken = await this.jwtService.signAsync(payload, {
      secret: jwtConstants.accessSecret,
      expiresIn: jwtConstants.accessExpiresIn as any,
      jwtid: crypto.randomUUID(),
    });

    const refreshToken = await this.jwtService.signAsync(payload, {
      secret: jwtConstants.refreshSecret,
      expiresIn: jwtConstants.refreshExpiresIn as any,
      jwtid: crypto.randomUUID(),
    });

    // Store the HASH of the refresh token (so even if our DB leaks the
    // attacker can't reuse it). We compare hashes during /auth/refresh.
    //
    // IMPORTANT: we use SHA-256 here (NOT bcrypt). The refresh token is a
    // signed JWT with built-in high entropy (the HMAC signature alone is
    // 256 random-looking bits) so it does NOT need bcrypt's slow work
    // factor. Also bcrypt silently truncates inputs to 72 bytes — and
    // JWTs share the same first ~80 bytes of header+payload, which would
    // make every refresh token from the same user collide. That broke
    // rotation entirely. SHA-256 reads the WHOLE token and is collision-safe.
    await this.prisma.user.update({
      where: { id: userId },
      data: { refreshToken: hashToken(refreshToken) },
    });

    return {
      accessToken,
      refreshToken,
      user: { id: userId, email, role },
    };
  }
}

// Small helper used to fingerprint refresh tokens before storing them in DB.
// Using a static SHA-256 (no salt) is correct here because we ALWAYS compare
// the FULL token: same input -> same output. We are not protecting weak
// passwords (which need bcrypt's salt + work factor), we are protecting an
// already-random 200+ char JWT.
function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}
