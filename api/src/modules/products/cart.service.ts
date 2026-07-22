import { Injectable, BadRequestException } from '@nestjs/common';
import { prisma } from '../../auth';

@Injectable()
export class CartService {
  async getCart(userId: string) {
    if (!userId) {
      throw new BadRequestException('userId is required');
    }
    try {
      const items = await prisma.cartItem.findMany({
        where: { userId },
        include: {
          product: {
            include: {
              organization: true,
            },
          },
        },
      });
      return items;
    } catch (err: any) {
      console.error('Failed to fetch cart:', err.message);
      return [];
    }
  }

  async syncCartItem(userId: string, productId: string, quantity: number) {
    if (!userId || !productId) {
      throw new BadRequestException('userId and productId are required');
    }
    try {
      const existing = await prisma.cartItem.findUnique({
        where: {
          userId_productId: {
            userId,
            productId,
          },
        },
      });

      if (existing) {
        if (quantity <= 0) {
          await prisma.cartItem.delete({
            where: { id: existing.id },
          });
          return { success: true, deleted: true };
        } else {
          const updated = await prisma.cartItem.update({
            where: { id: existing.id },
            data: { quantity: Math.floor(quantity) },
          });
          return { success: true, cartItem: updated };
        }
      } else {
        if (quantity <= 0) {
          return { success: true, ignored: true };
        }
        const created = await prisma.cartItem.create({
          data: {
            id: `crt-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
            userId,
            productId,
            quantity: Math.floor(quantity),
          },
        });
        return { success: true, cartItem: created };
      }
    } catch (err: any) {
      console.error('Failed to sync cart item:', err.message);
      throw new BadRequestException('Failed to sync cart');
    }
  }

  async removeCartItem(productId: string, userId: string) {
    if (!userId) {
      throw new BadRequestException('userId is required');
    }
    try {
      const existing = await prisma.cartItem.findUnique({
        where: {
          userId_productId: {
            userId,
            productId,
          },
        },
      });

      if (existing) {
        await prisma.cartItem.delete({
          where: { id: existing.id },
        });
      }
      return { success: true };
    } catch (err: any) {
      console.error('Failed to remove cart item:', err.message);
      throw new BadRequestException('Failed to update cart');
    }
  }

  async clearCart(userId: string) {
    if (!userId) {
      throw new BadRequestException('userId is required');
    }
    try {
      await prisma.cartItem.deleteMany({
        where: { userId },
      });
      return { success: true };
    } catch (err: any) {
      console.error('Failed to clear cart:', err.message);
      throw new BadRequestException('Failed to clear cart');
    }
  }
}
