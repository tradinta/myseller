import { Controller, Get, Post, Delete, Body, Param, Query, Inject } from '@nestjs/common';
import { CartService } from './cart.service';

@Controller('api/products/cart')
export class CartController {
  constructor(
    @Inject(CartService) private readonly cartService: CartService
  ) {}

  @Get()
  async getCart(@Query('userId') userId: string) {
    return this.cartService.getCart(userId);
  }

  @Post()
  async syncCartItem(@Body() body: { userId: string; productId: string; quantity: number }) {
    return this.cartService.syncCartItem(body.userId, body.productId, body.quantity);
  }

  @Delete(':productId')
  async removeCartItem(@Param('productId') productId: string, @Query('userId') userId: string) {
    return this.cartService.removeCartItem(productId, userId);
  }

  @Delete()
  async clearCart(@Query('userId') userId: string) {
    return this.cartService.clearCart(userId);
  }
}
