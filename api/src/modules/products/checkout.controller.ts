import { Controller, Get, Post, Body, Query, Inject } from '@nestjs/common';
import { CheckoutService } from './checkout.service';

@Controller('api/products')
export class CheckoutController {
  constructor(
    @Inject(CheckoutService) private readonly checkoutService: CheckoutService
  ) {}

  @Post('checkout')
  async handleCheckout(@Body() body: any) {
    return this.checkoutService.handleCheckout(body);
  }

  @Post('checkout/confirm')
  async confirmCheckout(@Body() body: { sessionId: string }) {
    return this.checkoutService.confirmCheckout(body.sessionId);
  }

  @Post('checkout/confirm-intent')
  async confirmPaymentIntent(@Body() body: { paymentIntentId: string; orderId: string }) {
    return this.checkoutService.confirmPaymentIntent(body.paymentIntentId, body.orderId);
  }

  @Post('checkout/validate')
  async validateCheckout(@Body() body: { items: { productId: string; quantity: number }[] }) {
    return this.checkoutService.validateCheckout(body.items);
  }

  @Post('checkout/failed-attempt')
  async logFailedCheckout(@Body() body: any) {
    return this.checkoutService.logFailedCheckout(body);
  }

  @Get('promo-code/validate')
  async validatePromoCode(
    @Query('code') code: string,
    @Query('orgId') orgId: string,
    @Query('userId') userId?: string
  ) {
    return this.checkoutService.validatePromoCode(code, orgId, userId);
  }
}
