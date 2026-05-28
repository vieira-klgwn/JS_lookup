// ============================================================================
// AUTH CONSTANTS — load secrets / expiry times from .env so they are NOT
// hardcoded in code. During the exam you only edit .env to change them.
// ============================================================================
export const jwtConstants = {
  accessSecret: process.env.JWT_ACCESS_SECRET || 'fallback-access-secret',
  accessExpiresIn: process.env.JWT_ACCESS_EXPIRES || '15m',
  refreshSecret: process.env.JWT_REFRESH_SECRET || 'fallback-refresh-secret',
  refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES || '7d',
};
