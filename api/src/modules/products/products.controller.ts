import { Controller, Get, Post, Patch, Delete, Body, Param, Inject, Query } from '@nestjs/common';
import { ProductsService } from './products.service';

@Controller('api/products')
export class ProductsController {
  constructor(
    @Inject(ProductsService) private readonly productsService: ProductsService
  ) {}

  @Get()
  async getProducts(
    @Query('organizationId') orgId?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('category') category?: string,
    @Query('sortBy') sortBy?: string,
    @Query('search') search?: string,
    @Query('includeHidden') includeHidden?: string,
  ) {
    const isIncludeHidden = includeHidden === 'true' || includeHidden === '1';
    if (orgId || page || limit || category || sortBy || search || isIncludeHidden) {
      const pageNum = page ? parseInt(page, 10) : 1;
      const limitNum = limit ? parseInt(limit, 10) : 12;
      return this.productsService.getProductsPaginated(orgId, pageNum, limitNum, category, sortBy, search, isIncludeHidden);
    }
    return this.productsService.getProducts(isIncludeHidden);
  }

  @Get(':id')
  async getProductById(@Param('id') id: string) {
    return this.productsService.getProductById(id);
  }

  @Post()
  async createProduct(@Body() body: any) {
    return this.productsService.createProduct(body);
  }

  @Patch(':id')
  async updateProduct(@Param('id') id: string, @Body() body: any) {
    return this.productsService.updateProduct(id, body);
  }

  @Patch(':id/status')
  async updateProductStatus(@Param('id') id: string, @Body() body: { status: string }) {
    return this.productsService.updateProductStatus(id, body.status);
  }

  @Delete(':id')
  async deleteProduct(@Param('id') id: string) {
    return this.productsService.deleteProduct(id);
  }

  @Post(':id/view')
  async recordProductView(
    @Param('id') productId: string,
    @Body() body: { userId?: string; ipAddress?: string; userAgent?: string }
  ) {
    return this.productsService.recordProductView(productId, body.userId, body.ipAddress, body.userAgent);
  }

  @Post('track-category-view')
  async trackCategoryView(
    @Body() body: { category: string; userId?: string; userAgent?: string; ip?: string }
  ) {
    return this.productsService.trackCategoryView(body.category, body.userId, body.userAgent, body.ip);
  }
}
