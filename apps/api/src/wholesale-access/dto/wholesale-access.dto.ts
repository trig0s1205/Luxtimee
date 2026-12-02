import {
  IsBoolean,
  IsEmail,
  IsOptional,
  IsString,
} from 'class-validator';
import { Transform } from 'class-transformer';
import {
  Uppercase,
  UppercaseOptional,
} from '../../common/decorators/uppercase.decorator';
import { sanitizePlainTextOptional } from '../../common/utils/sanitize-text.util';

export class CreateWholesaleAccessBodyDto {
  @IsString()
  @Uppercase()
  name!: string;

  @IsOptional()
  @IsEmail()
  email?: string;

  @IsOptional()
  @IsString()
  @UppercaseOptional()
  phone?: string;

  @IsOptional()
  @IsString()
  @Transform(({ value }) => sanitizePlainTextOptional(value, 2000))
  notes?: string;
}

export class UpdateWholesaleAccessBodyDto {
  @IsOptional()
  @IsString()
  @UppercaseOptional()
  name?: string;

  @IsOptional()
  @IsEmail()
  email?: string;

  @IsOptional()
  @IsString()
  @UppercaseOptional()
  phone?: string;

  @IsOptional()
  @IsString()
  @Transform(({ value }) => sanitizePlainTextOptional(value, 2000))
  notes?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class ActivateWholesaleSessionDto {
  @IsString()
  token!: string;
}
