// ============================================================================
// @CurrentUser() DECORATOR — short-hand for req.user.
// ============================================================================
// Instead of writing:
//
//   getProfile(@Req() req) { return req.user; }
//
// We can write the more readable:
//
//   getProfile(@CurrentUser() user) { return user; }
// ============================================================================
import { createParamDecorator, ExecutionContext } from '@nestjs/common';

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();
    return request.user;
  },
);
