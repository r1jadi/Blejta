import {
  BadRequestException,
  Body,
  Controller,
  Headers,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  UseGuards,
  type RawBodyRequest,
} from '@nestjs/common';
import { SkipThrottle } from '@nestjs/throttler';
import { IsInt, IsString, Matches, Min } from 'class-validator';
import type { Request } from 'express';
import type { AuthUser } from '../auth/auth.types';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PaymentsService } from './payments.service';

class CreateIntentDto {
  @IsInt()
  @Min(1)
  orderId: number;
}

class ConfirmPaymentDto {
  @IsString()
  @Matches(/^pi_[A-Za-z0-9]+$/)
  paymentIntentId: string;
}

@Controller('payments')
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @UseGuards(JwtAuthGuard)
  @Post('create-intent')
  createIntent(@Body() { orderId }: CreateIntentDto, @CurrentUser() user: AuthUser) {
    return this.paymentsService.createPaymentIntent(orderId, user);
  }

  @UseGuards(JwtAuthGuard)
  @Post('confirm')
  @HttpCode(HttpStatus.OK)
  confirm(@Body() { paymentIntentId }: ConfirmPaymentDto, @CurrentUser() user: AuthUser) {
    return this.paymentsService.confirmPayment(paymentIntentId, user);
  }

  /** Stripe calls this directly; authenticity is checked via the signature over the raw body. */
  @SkipThrottle()
  @Post('webhook')
  @HttpCode(HttpStatus.OK)
  webhook(@Headers('stripe-signature') signature: string, @Req() req: RawBodyRequest<Request>) {
    if (!signature) throw new BadRequestException('Missing stripe-signature header');
    if (!req.rawBody) throw new BadRequestException('Missing request body');
    return this.paymentsService.handleWebhook(signature, req.rawBody);
  }
}
