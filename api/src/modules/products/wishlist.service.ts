import { Injectable, BadRequestException } from '@nestjs/common';
import { prisma } from '../../auth';

@Injectable()
export class WishlistService {
  async getWishlist(userId: string) {
    if (!userId) {
      throw new BadRequestException('userId is required');
    }
    try {
      const items = await prisma.wishlist.findMany({
        where: { userId },
        include: {
          product: {
            include: {
              organization: true,
            },
          },
        },
      });
      return items.map((i) => i.product);
    } catch (err: any) {
      console.error('Failed to fetch wishlist:', err.message);
      return [];
    }
  }

  async toggleWishlist(productId: string, userId: string) {
    if (!userId) {
      throw new BadRequestException('userId is required');
    }
    try {
      const existing = await prisma.wishlist.findUnique({
        where: {
          userId_productId: {
            userId,
            productId,
          },
        },
      });

      if (existing) {
        await prisma.wishlist.delete({
          where: {
            id: existing.id,
          },
        });
        return { success: true, wishlisted: false };
      } else {
        await prisma.wishlist.create({
          data: {
            id: `wsh-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
            userId,
            productId,
          },
        });
        return { success: true, wishlisted: true };
      }
    } catch (err: any) {
      console.error('Failed to toggle wishlist:', err.message);
      throw new BadRequestException('Failed to update wishlist');
    }
  }
}
