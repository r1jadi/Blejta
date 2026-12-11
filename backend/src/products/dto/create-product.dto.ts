import { Transform } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { trim } from '../../common/transforms';

export const PRODUCT_TYPES = ['CLOTHING', 'PHONE_CASE', 'GENERIC'] as const;
export type ProductType = (typeof PRODUCT_TYPES)[number];
export const CLOTHING_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];

/** Drop empty strings (e.g. blank image inputs in the admin form). */
const compactStrings = ({ value }: { value: unknown }) =>
  Array.isArray(value)
    ? value.map((v) => (typeof v === 'string' ? v.trim() : v)).filter((v) => v !== '')
    : value;

export class CreateProductDto {
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  name: string;

  @IsOptional()
  @IsString()
  @MaxLength(5000)
  description?: string;

  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  @Max(1_000_000)
  price: number;

  @Transform(compactStrings)
  @IsArray()
  @ArrayMaxSize(20)
  @IsString({ each: true })
  @MaxLength(2048, { each: true })
  images: string[];

  @IsOptional()
  @IsIn(PRODUCT_TYPES)
  productType?: ProductType;

  @IsOptional()
  @IsArray()
  @IsIn(CLOTHING_SIZES, { each: true })
  availableSizes?: string[];

  @IsOptional()
  @Transform(compactStrings)
  @IsArray()
  @ArrayMaxSize(100)
  @IsString({ each: true })
  availableModels?: string[];

  @IsOptional()
  @Transform(compactStrings)
  @IsArray()
  @ArrayMaxSize(50)
  @IsString({ each: true })
  availableColors?: string[];

  @IsOptional()
  @IsBoolean()
  requiresFootSize?: boolean;

  @IsOptional()
  @Transform(compactStrings)
  @IsArray()
  @ArrayMaxSize(30)
  @IsString({ each: true })
  availableFootSizes?: string[];
}
