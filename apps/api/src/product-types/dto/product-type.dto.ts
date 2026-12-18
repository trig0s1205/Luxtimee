import { Type } from 'class-transformer';
import { IsBoolean, IsInt, IsOptional, IsString, Min, MinLength } from 'class-validator';

export class CreateProductTypeDto {
  @IsString()
  @MinLength(2)
  name!: string;

  @IsOptional()
  @IsBoolean()
  isWatch?: boolean;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Type(() => Number)
  packagingCostCop?: number;

  @IsOptional()
  @IsBoolean()
  applyPackagingLocal?: boolean;

  @IsOptional()
  @IsBoolean()
  applyPackagingWeb?: boolean;
}

export class UpdateProductTypeDto {
  @IsOptional()
  @IsString()
  @MinLength(2)
  name?: string;

  @IsOptional()
  @IsBoolean()
  isWatch?: boolean;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Type(() => Number)
  packagingCostCop?: number;

  @IsOptional()
  @IsBoolean()
  applyPackagingLocal?: boolean;

  @IsOptional()
  @IsBoolean()
  applyPackagingWeb?: boolean;

  @IsOptional()
  @IsBoolean()
  active?: boolean;
}
