import { ApiProperty } from '@nestjs/swagger';
import { IsString, MinLength } from 'class-validator';

// User clicks the email link (which contains ?token=...) and submits this DTO
// together with their new password.
export class ResetPasswordDto {
  @ApiProperty({ example: 'abc123tokenfromemail' })
  @IsString()
  token!: string;

  @ApiProperty({ example: 'NewStrongPass1!' })
  @IsString()
  @MinLength(6)
  newPassword!: string;
}
