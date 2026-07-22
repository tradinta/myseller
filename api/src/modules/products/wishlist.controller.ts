import { Controller, Get, Post, Body, Param, Query, Inject } from '@nestjs/common';
import { WishlistService } from './wishlist.service';

@Controller('api/products')
export class WishlistController {
  constructor(
    @Inject(WishlistService) private readonly wishlistService: WishlistService
  ) {}

  @Get('wishlist')
  async getWishlist(@Query('userId') userId: string) {
    return this.wishlistService.getWishlist(userId);
  }

  @Post(':id/wishlist')
  async toggleWishlist(@Param('id') productId: string, @Body() body: { userId: string }) {
    return this.wishlistService.toggleWishlist(productId, body.userId);
  }
}
