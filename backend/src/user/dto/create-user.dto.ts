// DTOs for the User module. Used for create/update/list endpoints.
import { ApiProperty } from '@nestjs/swagger';
import {
  IsEmail,
  IsEnum,
  IsOptional,
  IsString,
  MinLength,
} from 'class-validator';
import { Role } from '../../generated/prisma/enums';

export class CreateUserDto {
  @ApiProperty() @IsEmail() email!: string;
  @ApiProperty() @IsString() firstName!: string;
  @ApiProperty() @IsString() lastName!: string;
  @ApiProperty({ required: false }) @IsOptional() @IsString() phoneNumber?: string;
  @ApiProperty() @IsString() @MinLength(6) password!: string;

  // role is OPTIONAL — only ADMIN can pass it; the controller enforces that.
  @ApiProperty({ enum: ['ADMIN', 'USER'], required: false })
  @IsOptional()
  @IsEnum({ ADMIN: 'ADMIN', USER: 'USER' } as any)
  role?: Role;
}
