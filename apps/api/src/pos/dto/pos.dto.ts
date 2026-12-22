import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsEmail,
  IsIn,
  IsInt,
  IsOptional,
  IsUUID,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';

const POS_SORT = ['newest', 'price_asc', 'price_desc', 'brand_asc'] as const;
const PAYMENT_METHODS = ['EFECTIVO', 'TRANSFERENCIA', 'DATAFONO_BOLD'] as const;
const DATE_YMD = /^\d{4}-\d{2}-\d{2}$/;

export class PosCatalogQueryDto {
  @IsOptional()
  @IsString()
  @MaxLength(60)
  search?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  brand?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  category?: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  gender?: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  dialColor?: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  strapMaterial?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Type(() => Number)
  minPrice?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Type(() => Number)
  maxPrice?: number;

  @IsOptional()
  @IsIn(POS_SORT)
  sort?: (typeof POS_SORT)[number];

  @IsOptional()
  @IsInt()
  @Min(1)
  @Type(() => Number)
  page?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(48)
  @Type(() => Number)
  limit?: number;

  @IsOptional()
  @Transform(({ value }) => {
    if (value === true || value === 'true' || value === '1') return true;
    if (value === false || value === 'false' || value === '0') return false;
    return undefined;
  })
  @IsBoolean()
  inStock?: boolean;
}

export class PosWatchesSearchDto {
  @IsString()
  @MinLength(2)
  @MaxLength(30)
  search!: string;
}

export class PosCustomersQueryDto {
  @IsString()
  @MinLength(3)
  @MaxLength(60)
  q!: string;
}

export class PosMySalesQueryDto {
  @IsOptional()
  @IsString()
  @Matches(DATE_YMD)
  date?: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  sellerId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  search?: string;

  @IsOptional()
  @IsIn(['EFECTIVO', 'TRANSFERENCIA', 'DATAFONO_BOLD'])
  method?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Type(() => Number)
  page?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(100)
  @Type(() => Number)
  limit?: number;
}

export class HideVoidedPosSalesDto {
  @IsOptional()
  @IsString()
  @Matches(DATE_YMD)
  date?: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  sellerId?: string;
}

export class PosCustomerDto {
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  name!: string;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  document?: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  @Matches(/^[0-9+\s]*$/)
  phone?: string;

  @IsOptional()
  @IsEmail()
  @MaxLength(120)
  email?: string;
}

export class PosSaleItemDto {
  @IsString()
  @MinLength(1)
  @MaxLength(40)
  watchId!: string;

  @IsInt()
  @Min(1)
  @Max(10)
  @Type(() => Number)
  quantity!: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Type(() => Number)
  discountAmount?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(100)
  @Type(() => Number)
  discountPercent?: number;
}

export class PosPaymentDto {
  @IsIn(PAYMENT_METHODS)
  method!: (typeof PAYMENT_METHODS)[number];

  @IsInt()
  @Min(1)
  @Type(() => Number)
  amount!: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Type(() => Number)
  cashReceived?: number;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  reference?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  proofUrl?: string;

  @IsOptional()
  @IsString()
  @MaxLength(12)
  approvalCode?: string;

  @IsOptional()
  @IsString()
  @MaxLength(4)
  cardLast4?: string;
}

export class CreatePosSaleDto {
  @ValidateNested()
  @Type(() => PosCustomerDto)
  customer!: PosCustomerDto;

  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(20)
  @ValidateNested({ each: true })
  @Type(() => PosSaleItemDto)
  items!: PosSaleItemDto[];

  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(4)
  @ValidateNested({ each: true })
  @Type(() => PosPaymentDto)
  payments!: PosPaymentDto[];

  @IsOptional()
  @IsString()
  @MaxLength(300)
  note?: string;

  @IsOptional()
  @IsUUID()
  idempotencyKey?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Type(() => Number)
  discountAmount?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(100)
  @Type(() => Number)
  discountPercent?: number;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  discountReason?: string;
}

export class VoidPosSaleDto {
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MinLength(5)
  @MaxLength(500)
  reason!: string;
}

export class CashClosingPreviewQueryDto {
  @IsOptional()
  @IsString()
  @Matches(DATE_YMD)
  date?: string;
}

export class CreateCashClosingDto {
  @IsString()
  @Matches(DATE_YMD)
  date!: string;

  @IsInt()
  @Min(0)
  @Type(() => Number)
  openingCash!: number;

  @IsInt()
  @Min(0)
  @Type(() => Number)
  countedCash!: number;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string;
}

export class CashClosingsQueryDto {
  @IsOptional()
  @IsString()
  @Matches(DATE_YMD)
  from?: string;

  @IsOptional()
  @IsString()
  @Matches(DATE_YMD)
  to?: string;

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

export class CreateCashOutDto {
  @IsString()
  @Matches(DATE_YMD)
  date!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(120)
  name!: string;

  @IsInt()
  @Min(1)
  @Type(() => Number)
  amount!: number;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string;
}
