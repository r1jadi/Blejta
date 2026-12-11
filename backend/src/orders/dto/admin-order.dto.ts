import { PartialType } from '@nestjs/mapped-types';
import {
  IsArray,
  IsIn,
  IsInt,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';
import { DeliveryDetailsDto, ORDER_STATUSES, PAYMENT_METHODS, PAYMENT_STATUSES } from './create-order.dto';

/** Manual order entry from the admin panel. Admins may set totals and statuses directly. */
export class AdminCreateOrderDto extends DeliveryDetailsDto {
  @IsOptional() // null = guest / phone order
  @IsInt()
  userId?: number | null;

  @IsArray()
  @IsObject({ each: true })
  items: Record<string, unknown>[];

  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  subtotal?: number;

  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  shippingCost?: number;

  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  total?: number;

  @IsOptional()
  @IsIn(ORDER_STATUSES)
  status?: string;

  @IsOptional()
  @IsIn(PAYMENT_METHODS)
  paymentMethod?: string;

  @IsOptional()
  @IsIn(PAYMENT_STATUSES)
  paymentStatus?: string;

  @IsOptional()
  @IsString()
  paymentIntentId?: string | null;
}

export class AdminUpdateOrderDto extends PartialType(AdminCreateOrderDto) {}

export class UpdateOrderStatusDto {
  @IsIn(ORDER_STATUSES)
  status: string;
}
