import { Type } from 'class-transformer';
import { IsInt, IsOptional, Max, Min } from 'class-validator';

export class WholesaleBestSellersQueryDto {
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(365)
  @Type(() => Number)
  days?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(48)
  @Type(() => Number)
  limit?: number;
}
