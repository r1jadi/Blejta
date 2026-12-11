import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min, ValidateNested } from 'class-validator';

export class VariantDto {
  @IsIn(['size', 'model', 'color', 'footSize'])
  type: 'size' | 'model' | 'color' | 'footSize';

  @IsString()
  @MaxLength(100)
  value: string;
}

/** What a client may send for a cart/checkout line. Prices are never trusted from the client. */
export class LineItemDto {
  @IsInt()
  @Min(1)
  productId: number;

  @IsInt()
  @Min(1)
  @Max(99)
  qty: number;

  @IsOptional()
  @ValidateNested()
  @Type(() => VariantDto)
  variant?: VariantDto;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  color?: string;

  @IsOptional()
  @IsString()
  @MaxLength(10)
  footSize?: string;
}
