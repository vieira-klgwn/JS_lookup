import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsNumber, IsOptional, IsString, Min } from 'class-validator';

// CreateProductDto — sent on POST /products
export class CreateProductDto {
  @ApiProperty() @IsString() name!: string;
  @ApiProperty({ required: false }) @IsOptional() @IsString() description?: string;
  @ApiProperty() @IsNumber() @Min(0) price!: number;
  @ApiProperty({ required: false }) @IsOptional() @IsInt() @Min(0) quantity?: number;
  @ApiProperty({ required: false }) @IsOptional() @IsString() status?: string;
}
