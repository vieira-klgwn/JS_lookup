// ============================================================================
// AUTH CONTROLLER — exposes the HTTP endpoints. Logic stays in auth.service.
// ============================================================================
//   POST   /auth/register         public        register a USER
//   POST   /auth/login            public        login -> tokens
//   POST   /auth/logout           JWT (access)  clear refresh token
//   POST   /auth/refresh          JWT (refresh) rotate token pair
//   POST   /auth/forgot-password  public        send reset email
//   POST   /auth/reset-password   public        verify token + new password
//   GET    /auth/profile          JWT (access)  return current user
// ============================================================================
import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Request,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags, ApiOperation } from '@nestjs/swagger';
import { AuthService } from './auth.service';
import { LocalAuthGuard } from './local-auth.guard';
import { JwtAuthGuard } from './jwt-auth.guard';
import { JwtRefreshGuard } from './jwt-refresh.guard';
import { CurrentUser } from './current-user.decorator';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  // -------------------------------------------------------------------------
  // REGISTER — creates a new USER and immediately returns tokens so the
  // frontend can log them straight in.
  // -------------------------------------------------------------------------
  @Post('register')
  @ApiOperation({ summary: 'Create a new USER account' })
  register(@Body() dto: RegisterDto) {
    return this.authService.register(dto);
  }

  // -------------------------------------------------------------------------
  // LOGIN — Passport-Local runs first (because of @UseGuards(LocalAuthGuard))
  // and attaches the validated user to req.user. We just hand it off.
  // We pass `dto` purely so Swagger displays the body shape.
  // -------------------------------------------------------------------------
  @UseGuards(LocalAuthGuard)
  @HttpCode(HttpStatus.OK)
  @Post('login')
  @ApiOperation({ summary: 'Login with email + password' })
  login(@Request() req: any, @Body() _dto: LoginDto) {
    return this.authService.login(req.user);
  }

  // -------------------------------------------------------------------------
  // LOGOUT — needs the access token to know WHO is logging out.
  // -------------------------------------------------------------------------
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Post('logout')
  @HttpCode(HttpStatus.OK)
  logout(@CurrentUser() user: { userId: number }) {
    return this.authService.logout(user.userId);
  }

  // -------------------------------------------------------------------------
  // REFRESH — client puts the REFRESH token in the Authorization header.
  // JwtRefreshGuard verifies it; we then rotate the pair.
  // -------------------------------------------------------------------------
  @UseGuards(JwtRefreshGuard)
  @ApiBearerAuth()
  @Post('refresh')
  refresh(
    @CurrentUser() user: { userId: number; refreshToken: string },
  ) {
    return this.authService.refreshTokens(user.userId, user.refreshToken);
  }

  // -------------------------------------------------------------------------
  // FORGOT PASSWORD — public endpoint, sends an email if the address exists.
  // -------------------------------------------------------------------------
  @Post('forgot-password')
  @HttpCode(HttpStatus.OK)
  forgot(@Body() dto: ForgotPasswordDto) {
    return this.authService.forgotPassword(dto);
  }

  // -------------------------------------------------------------------------
  // RESET PASSWORD — public endpoint, body holds { token, newPassword }.
  // -------------------------------------------------------------------------
  @Post('reset-password')
  @HttpCode(HttpStatus.OK)
  reset(@Body() dto: ResetPasswordDto) {
    return this.authService.resetPassword(dto);
  }

  // -------------------------------------------------------------------------
  // PROFILE — minimal "who am I?" endpoint, used by the frontend on reload.
  // -------------------------------------------------------------------------
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Get('profile')
  profile(@CurrentUser() user: any) {
    return user;
  }
}
