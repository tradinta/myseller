import { Module } from '@nestjs/common';
import { ProductsController } from './products.controller';
import { ProductsService } from './products.service';
import { CartController } from './cart.controller';
import { CartService } from './cart.service';
import { WishlistController } from './wishlist.controller';
import { WishlistService } from './wishlist.service';
import { ReviewsController } from './reviews.controller';
import { ReviewsService } from './reviews.service';
import { CheckoutController } from './checkout.controller';
import { CheckoutService } from './checkout.service';
import { AddressesController } from './addresses.controller';

@Module({
  controllers: [
    CartController,
    WishlistController,
    ReviewsController,
    CheckoutController,
    AddressesController,
    ProductsController,
  ],
  providers: [
    ProductsService,
    CartService,
    WishlistService,
    ReviewsService,
    CheckoutService,
  ],
})
export class ProductsModule {}
