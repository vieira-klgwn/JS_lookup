import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsEnum, IsOptional, IsString, MinLength } from 'class-validator';
import { Role } from '../../generated/prisma/enums';

// Every field is optional because PUT/PATCH may update only a subset.
export class UpdateUserDto {
  @ApiProperty({ required: false }) @IsOptional() @IsEmail() email?: string;
  @ApiProperty({ required: false }) @IsOptional() @IsString() firstName?: string;
  @ApiProperty({ required: false }) @IsOptional() @IsString() lastName?: string;
  @ApiProperty({ required: false }) @IsOptional() @IsString() phoneNumber?: string;
  @ApiProperty({ required: false }) @IsOptional() @IsString() @MinLength(6) password?: string;
  @ApiProperty({ required: false, enum: ['ADMIN', 'USER'] })
  @IsOptional()
  @IsEnum({ ADMIN: 'ADMIN', USER: 'USER' } as any)
  role?: Role;
}
