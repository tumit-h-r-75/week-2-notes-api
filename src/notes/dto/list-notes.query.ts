import { Transform, Type } from 'class-transformer';
import { IsBoolean, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

export class ListNotesQuery {
  /** only notes with this tag */
  @IsOptional()
  @IsString()
  @MaxLength(30)
  @Transform(({ value }) => (typeof value === 'string' ? value.trim().toLowerCase() : value))
  tag?: string;

  /** text to look for in the title or body (case-insensitive) */
  @IsOptional()
  @IsString()
  @MaxLength(100)
  q?: string;

  /**
   * "true" / "false" from the query string. @Type(() => Boolean) would be wrong
   * here: Boolean("false") is true. So the two strings are mapped by hand and
   * anything else is left as it is, which @IsBoolean then rejects.
   */
  @IsOptional()
  @Transform(({ value }) => (value === 'true' ? true : value === 'false' ? false : value))
  @IsBoolean()
  pinned?: boolean;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit: number = 20;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  offset: number = 0;
}
