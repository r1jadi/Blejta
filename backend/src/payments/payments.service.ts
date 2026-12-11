import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Stripe from 'stripe';
import type { AuthUser } from '../auth/auth.types';
import { PrismaService } from '../prisma/prisma.service';

const CURRENCY = 'eur';
const toCents = (amount: number) => Math.round(amount * 100);

/** PaymentIntent states in which the customer can still (re)try paying. */
const REUSABLE_STATES: Stripe.PaymentIntent.Status[] = [
  'requires_payment_method',
  'requires_confirmation',
  'requires_action',
];

@Injectable()
export class PaymentsService {
  private readonly logger = new Logger(PaymentsService.name);
  private readonly stripe: Stripe | null;

  constructor(
    private readonly config: ConfigService,
    private readonly prisma: PrismaService,
  ) {
    const key = this.config.get<string>('STRIPE_SECRET_KEY');
    const configured = !!key && !key.includes('your_stripe');
    this.stripe = configured ? new Stripe(key) : null;
    if (!configured) this.logger.warn('STRIPE_SECRET_KEY not set: card payments are disabled.');
  }

  private requireStripe(): Stripe {
    if (!this.stripe) {
      throw new ServiceUnavailableException('Card payments are not available right now. Please choose cash on delivery.');
    }
    return this.stripe;
  }

  private async findOwnOrder(orderId: number, user: AuthUser) {
    const order = await this.prisma.order.findUnique({ where: { id: orderId } });
    if (!order || (order.userId !== user.id && user.role !== 'admin')) {
      throw new NotFoundException(`Order #${orderId} not found`);
    }
    return order;
  }

  /**
   * Create (or reuse) a PaymentIntent for an order. The amount always comes from the
   * order stored in the database, never from the client.
   */
  async createPaymentIntent(orderId: number, user: AuthUser) {
    const stripe = this.requireStripe();
    const order = await this.findOwnOrder(orderId, user);

    if (order.paymentMethod !== 'card') throw new BadRequestException('This order is not paid by card');
    if (order.paymentStatus === 'succeeded') throw new BadRequestException('This order has already been paid');

    const amount = toCents(order.total ?? 0);
    if (amount < 50) throw new BadRequestException('Order total is too low for card payment');

    // Going back and forth in checkout shouldn't create a new intent every time.
    if (order.paymentIntentId) {
      const existing = await stripe.paymentIntents.retrieve(order.paymentIntentId);
      if (REUSABLE_STATES.includes(existing.status) && existing.amount === amount) {
        return { clientSecret: existing.client_secret, paymentIntentId: existing.id };
      }
    }

    const intent = await stripe.paymentIntents.create(
      {
        amount,
        currency: CURRENCY,
        metadata: { orderId: String(order.id), userId: String(order.userId ?? '') },
        automatic_payment_methods: { enabled: true },
      },
      { idempotencyKey: `order-${order.id}-${amount}-${order.paymentIntentId ?? 'first'}` },
    );

    await this.prisma.order.update({
      where: { id: order.id },
      data: { paymentIntentId: intent.id, paymentStatus: 'pending' },
    });

    return { clientSecret: intent.client_secret, paymentIntentId: intent.id };
  }

  /** Called by the browser right after Stripe.js confirms. The webhook is the source of truth; this just makes the UI snappy. */
  async confirmPayment(paymentIntentId: string, user: AuthUser) {
    const stripe = this.requireStripe();
    const order = await this.prisma.order.findUnique({ where: { paymentIntentId } });
    if (!order || (order.userId !== user.id && user.role !== 'admin')) {
      throw new NotFoundException('Payment not found');
    }

    const intent = await stripe.paymentIntents.retrieve(paymentIntentId);
    if (intent.status !== 'succeeded') return { success: false, status: intent.status };

    await this.markPaid(intent);
    return { success: true, orderId: order.id };
  }

  async handleWebhook(signature: string, rawBody: Buffer) {
    const stripe = this.requireStripe();
    const secret = this.config.get<string>('STRIPE_WEBHOOK_SECRET');
    if (!secret) throw new ServiceUnavailableException('STRIPE_WEBHOOK_SECRET is not configured');

    let event: Stripe.Event;
    try {
      event = stripe.webhooks.constructEvent(rawBody, signature, secret);
    } catch (err) {
      this.logger.warn(`Webhook signature verification failed: ${(err as Error).message}`);
      throw new BadRequestException('Invalid webhook signature');
    }

    const intent = event.data.object as Stripe.PaymentIntent;
    switch (event.type) {
      case 'payment_intent.succeeded':
        await this.markPaid(intent);
        break;
      case 'payment_intent.payment_failed':
        await this.setPaymentStatus(intent.id, 'failed');
        break;
      case 'payment_intent.canceled':
        await this.setPaymentStatus(intent.id, 'canceled');
        break;
    }

    return { received: true };
  }

  /** Mark the order paid, but only if Stripe actually charged the order's full amount. */
  private async markPaid(intent: Stripe.PaymentIntent) {
    const order = await this.prisma.order.findUnique({ where: { paymentIntentId: intent.id } });
    if (!order || order.paymentStatus === 'succeeded') return;

    if (intent.amount_received !== toCents(order.total ?? 0) || intent.currency !== CURRENCY) {
      this.logger.error(
        `Amount mismatch for order #${order.id}: received ${intent.amount_received} ${intent.currency}, expected ${toCents(order.total ?? 0)} ${CURRENCY}`,
      );
      return;
    }

    await this.prisma.order.update({
      where: { id: order.id },
      data: { paymentStatus: 'succeeded', status: order.status === 'pending' ? 'confirmed' : order.status },
    });
  }

  private setPaymentStatus(paymentIntentId: string, paymentStatus: string) {
    return this.prisma.order.updateMany({
      where: { paymentIntentId, paymentStatus: { not: 'succeeded' } },
      data: { paymentStatus },
    });
  }
}
