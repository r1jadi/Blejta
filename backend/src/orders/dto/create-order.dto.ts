import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsIn,
  IsNotEmpty,
  IsString,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { LineItemDto } from '../../common/line-item.dto';
import { trim } from '../../common/transforms';

export const ORDER_STATUSES = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'] as const;
export const PAYMENT_METHODS = ['card', 'cash_on_delivery'] as const;
export const PAYMENT_STATUSES = ['pending', 'succeeded', 'failed', 'canceled', 'cash_on_delivery', 'refunded'] as const;

export class DeliveryDetailsDto {
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name: string;

  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  address: string;

  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(30)
  phone: string;
}

/**
 * Customer checkout. Only products, quantities and delivery details are accepted:
 * prices, totals and statuses are always computed on the server.
 */
export class CreateOrderDto extends DeliveryDetailsDto {
  @IsArray()
  @ArrayMinSize(1, { message: 'Your cart is empty' })
  @ArrayMaxSize(100)
  @ValidateNested({ each: true })
  @Type(() => LineItemDto)
  items: LineItemDto[];

  @IsIn(PAYMENT_METHODS)
  paymentMethod: (typeof PAYMENT_METHODS)[number];
}
