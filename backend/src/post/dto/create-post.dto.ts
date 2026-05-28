import { ApiProperty } from '@nestjs/swagger';
import {
  IsArray,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';

// Notice: we DO NOT accept authorId from the body.
// Instead we read the current user from the JWT and connect the post to them.
// This prevents users from creating posts on behalf of someone else.
export class CreatePostDto {
  @ApiProperty() @IsString() title!: string;
  @ApiProperty() @IsString() content!: string;
  @ApiProperty({ required: false }) @IsOptional() @IsString() status?: string;
  @ApiProperty({ required: false }) @IsOptional() @IsNumber() @Min(0) amount?: number;

  // N:M side — array of category IDs to attach to this post.
  @ApiProperty({ type: [Number], required: false })
  @IsOptional()
  @IsArray()
  @IsInt({ each: true })
  categoryIds?: number[];
}
