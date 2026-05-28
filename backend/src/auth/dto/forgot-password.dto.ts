import { ApiProperty } from '@nestjs/swagger';
import { IsEmail } from 'class-validator';

// User sends their email -> we create a reset token -> we email them a link.
export class ForgotPasswordDto {
  @ApiProperty({ example: 'jane@example.com' })
  @IsEmail()
  email!: string;
}
