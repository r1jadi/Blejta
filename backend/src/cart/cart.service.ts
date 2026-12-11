import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { UpdateCartDto } from './dto/update-cart.dto';

@Injectable()
export class CartService {
  constructor(private readonly prisma: PrismaService) {}

  /** Returns the user's cart, creating an empty one on first access. */
  getCart(userId: number) {
    return this.prisma.cart.upsert({
      where: { userId },
      update: {},
      create: { userId, items: [] },
    });
  }

  updateCart(userId: number, { items }: UpdateCartDto) {
    // Plain objects only: class instances aren't valid Prisma Json input.
    const data = JSON.parse(JSON.stringify(items));
    return this.prisma.cart.upsert({
      where: { userId },
      update: { items: data },
      create: { userId, items: data },
    });
  }

  async clearCart(userId: number) {
    await this.prisma.cart.updateMany({ where: { userId }, data: { items: [] } });
    return { message: 'Cart cleared successfully' };
  }
}
