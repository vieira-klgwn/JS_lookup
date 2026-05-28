import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

// Use on any route you want to protect with the ACCESS token.
//   @UseGuards(JwtAuthGuard)
//   @Get('something')
//   getThing(@Req() req) { return req.user; }
@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {}
