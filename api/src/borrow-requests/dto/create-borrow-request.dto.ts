import { Type } from 'class-transformer';
import {
  ArrayNotEmpty,
  IsArray,
  IsDateString,
  IsInt,
  IsOptional,
  ValidateIf,
} from 'class-validator';

export class CreateBorrowRequestDto {
  @ValidateIf((o) => !o.bookIds || o.bookIds.length === 0)
  @Type(() => Number)
  @IsInt()
  bookId?: number;

  @ValidateIf((o) => o.bookId === undefined)
  @IsArray()
  @ArrayNotEmpty()
  @Type(() => Number)
  @IsInt({ each: true })
  bookIds?: number[];

  @IsOptional()
  @IsDateString()
  dueDate?: string;
}
