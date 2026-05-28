// ============================================================================
// DTO = Data Transfer Object — describes the SHAPE of data the API expects.
// ============================================================================
// class-validator decorators run automatically because we enable
// `app.useGlobalPipes(new ValidationPipe(...))` in main.ts.
// If the request body fails ANY decorator, Nest sends a 400 Bad Request
// before our controller method even runs. This is your input safety net.
// ============================================================================
import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsOptional, IsString, MinLength } from 'class-validator';

export class RegisterDto {
  // @ApiProperty exposes the field in Swagger docs (UI at /api/docs).
  @ApiProperty({ example: 'jane@example.com' })
  @IsEmail({}, { message: 'Email must be a valid email address' })
  email!: string;

  @ApiProperty({ example: 'Jane' })
  @IsString()
  firstName!: string;

  @ApiProperty({ example: 'Doe' })
  @IsString()
  lastName!: string;

  @ApiProperty({ example: '+250788000000', required: false })
  @IsOptional()
  @IsString()
  phoneNumber?: string;

  @ApiProperty({ example: 'StrongPass1!' })
  @IsString()
  @MinLength(6, { message: 'Password must be at least 6 characters' })
  password!: string;
}
