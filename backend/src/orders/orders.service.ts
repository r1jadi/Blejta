import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { AuthUser } from '../auth/auth.types';
import type { LineItemDto } from '../common/line-item.dto';
import { roundMoney } from '../common/money';
import { PrismaService } from '../prisma/prisma.service';
import { AdminCreateOrderDto, AdminUpdateOrderDto } from './dto/admin-order.dto';
import { CreateOrderDto } from './dto/create-order.dto';

const withUser = { user: { select: { id: true, name: true, email: true } } } as const;

const list = (value: unknown): string[] => (Array.isArray(value) ? (value as string[]) : []);

@Injectable()
export class OrdersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  /**
   * Customer checkout. Looks every product up, checks the chosen options are valid,
   * and snapshots name + price from the database so the client can't set its own prices.
   */
  async create(userId: number, dto: CreateOrderDto) {
    const ids = [...new Set(dto.items.map((i) => i.productId))];
    const products = await this.prisma.product.findMany({ where: { id: { in: ids } } });
    const byId = new Map(products.map((p) => [p.id, p]));

    const items = dto.items.map((item) => {
      const product = byId.get(item.productId);
      if (!product) {
        throw new BadRequestException(`A product in your cart is no longer available (ID ${item.productId})`);
      }
      this.assertValidOptions(product, item);
      return {
        productId: product.id,
        name: product.name,
        price: product.price,
        qty: item.qty,
        image: list(product.images)[0] ?? null,
        ...(item.variant && { variant: { type: item.variant.type, value: item.variant.value } }),
        ...(item.color && { color: item.color }),
        ...(item.footSize && { footSize: item.footSize }),
      };
    });

    const subtotal = roundMoney(items.reduce((sum, i) => sum + i.price * i.qty, 0));
    const shippingCost = roundMoney(Number(this.config.get('SHIPPING_COST', 0)));
    const isCash = dto.paymentMethod === 'cash_on_delivery';

    return this.prisma.order.create({
      data: {
        userId,
        items,
        name: dto.name,
        address: dto.address,
        phone: dto.phone,
        subtotal,
        shippingCost,
        total: roundMoney(subtotal + shippingCost),
        paymentMethod: dto.paymentMethod,
        status: isCash ? 'confirmed' : 'pending',
        paymentStatus: isCash ? 'cash_on_delivery' : 'pending',
      },
    });
  }

  private assertValidOptions(
    product: { name: string; productType: string; requiresFootSize: boolean } & Record<string, unknown>,
    item: LineItemDto,
  ) {
    const fail = (what: string) => {
      throw new BadRequestException(`Please choose a valid ${what} for "${product.name}"`);
    };

    if (product.productType === 'CLOTHING') {
      if (item.variant?.type !== 'size' || !list(product.availableSizes).includes(item.variant.value)) fail('size');
    } else if (product.productType === 'PHONE_CASE') {
      if (item.variant?.type !== 'model' || !list(product.availableModels).includes(item.variant.value)) fail('model');
    }
    if (product.requiresFootSize && !list(product.availableFootSizes).includes(item.footSize ?? '')) {
      fail('foot size');
    }
    if (item.color && !list(product.availableColors).includes(item.color)) fail('color');
  }

  /** Manual order entry by an admin. */
  createByAdmin(dto: AdminCreateOrderDto) {
    const paymentMethod = dto.paymentMethod ?? 'card';
    const isCash = paymentMethod === 'cash_on_delivery';
    return this.prisma.order.create({
      data: {
        userId: dto.userId ?? null,
        items: dto.items as object[],
        name: dto.name,
        address: dto.address,
        phone: dto.phone,
        subtotal: dto.subtotal ?? 0,
        shippingCost: dto.shippingCost ?? 0,
        total: dto.total ?? roundMoney((dto.subtotal ?? 0) + (dto.shippingCost ?? 0)),
        paymentMethod,
        status: dto.status ?? (isCash ? 'confirmed' : 'pending'),
        paymentStatus: dto.paymentStatus ?? (isCash ? 'cash_on_delivery' : 'pending'),
        paymentIntentId: dto.paymentIntentId ?? null,
      },
      include: withUser,
    });
  }

  findAll() {
    return this.prisma.order.findMany({ orderBy: { id: 'desc' }, include: withUser });
  }

  findByUserId(userId: number) {
    return this.prisma.order.findMany({ where: { userId }, orderBy: { id: 'desc' } });
  }

  /** Customers can only see their own orders; admins can see any. */
  async findOneFor(id: number, requester: AuthUser) {
    const order = await this.prisma.order.findUnique({ where: { id }, include: withUser });
    // 404 rather than 403 so order IDs can't be probed.
    if (!order || (requester.role !== 'admin' && order.userId !== requester.id)) {
      throw new NotFoundException(`Order #${id} not found`);
    }
    return order;
  }

  private async assertExists(id: number) {
    const exists = await this.prisma.order.count({ where: { id } });
    if (!exists) throw new NotFoundException(`Order #${id} not found`);
  }

  async update(id: number, dto: AdminUpdateOrderDto) {
    await this.assertExists(id);
    const { items, ...rest } = dto;
    return this.prisma.order.update({
      where: { id },
      data: { ...rest, ...(items !== undefined && { items: items as object[] }) },
      include: withUser,
    });
  }

  async updateStatus(id: number, status: string) {
    await this.assertExists(id);
    return this.prisma.order.update({ where: { id }, data: { status } });
  }

  async remove(id: number) {
    await this.assertExists(id);
    await this.prisma.order.delete({ where: { id } });
    return { message: 'Order deleted successfully' };
  }
}
