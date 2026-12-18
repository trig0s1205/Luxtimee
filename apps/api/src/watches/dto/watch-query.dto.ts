import { IsEnum, IsIn, IsInt, IsOptional, IsString, Min } from 'class-validator';
import { Type } from 'class-transformer';

const WATCH_STATUS_VALUES = ['DISPONIBLE', 'AGOTADO'] as const;

export class WatchQueryDto {
  @IsOptional()
  @IsString()
  brand?: string;

  @IsOptional()
  @IsString()
  productTypeId?: string;

  @IsOptional()
  @IsString()
  search?: string;

  /** `sellable`: catálogo publicado, ficha completa y stock > 0. Vacío = todos (inventario). */
  @IsOptional()
  @IsIn(['sellable'])
  availability?: 'sellable';

  @IsOptional()
  @IsEnum(WATCH_STATUS_VALUES)
  status?: (typeof WATCH_STATUS_VALUES)[number];

  @IsOptional()
  @IsInt()
  @Min(1)
  @Type(() => Number)
  page?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Type(() => Number)
  limit?: number;
}
