import { Controller, Get, Post, Put, Delete, Body, Query, Param, BadRequestException } from '@nestjs/common';
import { prisma } from '../../auth';

@Controller('api/products')
export class AddressesController {

  @Get('addresses')
  async getAddresses(@Query('userId') userId: string) {
    if (!userId) {
      throw new BadRequestException('User ID is required');
    }
    console.log(`[AddressesController] GET addresses query for userId: "${userId}"`);
    const results = await prisma.userAddress.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' }
    });
    console.log(`[AddressesController] GET addresses returned count: ${results.length}`);
    return results;
  }

  @Post('addresses')
  async createOrUpdateAddress(@Body() body: any) {
    const { userId, county, town, address, isDefault, id } = body;
    console.log(`[AddressesController] POST create/update address for userId: "${userId}":`, { county, town, address, isDefault, id });
    if (!userId || !county || !town || !address) {
      throw new BadRequestException('userId, county, town, and address are required');
    }

    // Check count for new address
    if (!id) {
      const count = await prisma.userAddress.count({ where: { userId } });
      if (count >= 10) {
        throw new BadRequestException('You can save up to 10 addresses only.');
      }
    }

    // Determine if it should be default
    const count = await prisma.userAddress.count({ where: { userId } });
    let shouldBeDefault = isDefault || count === 0;

    if (shouldBeDefault) {
      // Set all other addresses for this user to isDefault: false
      await prisma.userAddress.updateMany({
        where: { userId },
        data: { isDefault: false }
      });
    }

    if (id) {
      return prisma.userAddress.update({
        where: { id },
        data: { county, town, address, isDefault: shouldBeDefault }
      });
    } else {
      return prisma.userAddress.create({
        data: {
          userId,
          county,
          town,
          address,
          isDefault: shouldBeDefault
        }
      });
    }
  }

  @Put('addresses/:id/default')
  async setDefaultAddress(@Param('id') id: string, @Query('userId') userId: string) {
    if (!userId) {
      throw new BadRequestException('User ID is required');
    }

    // Check if address exists
    const address = await prisma.userAddress.findFirst({
      where: { id, userId }
    });
    if (!address) {
      throw new BadRequestException('Address not found');
    }

    // Set all other addresses to false
    await prisma.userAddress.updateMany({
      where: { userId },
      data: { isDefault: false }
    });

    // Set this one to true
    return prisma.userAddress.update({
      where: { id },
      data: { isDefault: true }
    });
  }

  @Delete('addresses/:id')
  async deleteAddress(@Param('id') id: string, @Query('userId') userId: string) {
    if (!userId) {
      throw new BadRequestException('User ID is required');
    }

    const address = await prisma.userAddress.findFirst({
      where: { id, userId }
    });
    if (!address) {
      throw new BadRequestException('Address not found');
    }

    await prisma.userAddress.delete({
      where: { id }
    });

    // If we deleted the default address, and we still have other addresses, make the first one default
    if (address.isDefault) {
      const nextAddress = await prisma.userAddress.findFirst({
        where: { userId },
        orderBy: { createdAt: 'asc' }
      });
      if (nextAddress) {
        await prisma.userAddress.update({
          where: { id: nextAddress.id },
          data: { isDefault: true }
        });
      }
    }

    return { success: true };
  }

  @Delete('user/payment-cards')
  async deletePaymentCard(
    @Query('userId') userId: string,
    @Query('brand') brand: string,
    @Query('last4') last4: string
  ) {
    if (!userId || !brand || !last4) {
      throw new BadRequestException('userId, brand, and last4 are required');
    }

    await prisma.order.updateMany({
      where: {
        userId,
        cardBrand: brand,
        cardLast4: last4
      },
      data: {
        cardBrand: null,
        cardLast4: null
      }
    });

    return { success: true };
  }

  @Get('user/mpesa')
  async getMpesaNumber(@Query('userId') userId: string) {
    if (!userId) {
      throw new BadRequestException('User ID is required');
    }
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { mpesaNumber: true }
    });
    return { mpesaNumber: user?.mpesaNumber || '' };
  }

  @Post('user/mpesa')
  async saveMpesaNumber(@Body() body: { userId: string; mpesaNumber: string }) {
    const { userId, mpesaNumber } = body;
    if (!userId) {
      throw new BadRequestException('User ID is required');
    }
    return prisma.user.update({
      where: { id: userId },
      data: { mpesaNumber },
      select: { id: true, mpesaNumber: true }
    });
  }

  @Get('user/payment-cards')
  async getPaymentCards(@Query('userId') userId: string) {
    if (!userId) {
      throw new BadRequestException('User ID is required');
    }

    // Get unique payment card details from past orders
    const orders = await prisma.order.findMany({
      where: { 
        userId,
        paymentStatus: 'paid',
        paymentMethod: 'stripe',
        cardLast4: { not: null }
      },
      select: {
        cardBrand: true,
        cardLast4: true,
        createdAt: true
      },
      orderBy: { createdAt: 'desc' }
    });

    // Unique by brand and last4
    const uniqueCards: any[] = [];
    const seen = new Set<string>();

    for (const ord of orders) {
      const key = `${ord.cardBrand}-${ord.cardLast4}`;
      if (!seen.has(key)) {
        seen.add(key);
        uniqueCards.push({
          brand: ord.cardBrand,
          last4: ord.cardLast4,
          createdAt: ord.createdAt
        });
      }
    }

    return uniqueCards;
  }
}
