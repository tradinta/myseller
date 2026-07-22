import { Controller, Get, Post, Body, Param, Query, Inject } from '@nestjs/common';
import { ReviewsService } from './reviews.service';

@Controller('api/products')
export class ReviewsController {
  constructor(
    @Inject(ReviewsService) private readonly reviewsService: ReviewsService
  ) {}

  @Get('reviews/user')
  async getUserReviews(
    @Query('userId') userId: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string
  ) {
    const p = page ? parseInt(page, 10) : 1;
    const l = limit ? parseInt(limit, 10) : 10;
    return this.reviewsService.getUserReviews(userId, p, l);
  }

  @Get(':id/purchase-status')
  async getPurchaseStatus(@Param('id') productId: string, @Query('userId') userId?: string) {
    return this.reviewsService.getPurchaseStatus(productId, userId);
  }

  @Get(':id/reviews')
  async getProductReviews(@Param('id') productId: string, @Query('userId') userId?: string) {
    return this.reviewsService.getProductReviews(productId, userId);
  }

  @Post(':id/reviews')
  async createReview(
    @Param('id') productId: string,
    @Body() body: { userId: string; rating: number; comment: string; imageUrl?: string }
  ) {
    return this.reviewsService.createReview(productId, body.userId, body.rating, body.comment, body.imageUrl);
  }

  @Post('reviews/:reviewId/react')
  async reactToReview(
    @Param('reviewId') reviewId: string,
    @Body() body: { userId: string; type: 'LIKE' | 'DISLIKE' | null }
  ) {
    return this.reviewsService.reactToReview(reviewId, body.userId, body.type);
  }

  @Post('reviews/:reviewId/reply')
  async replyToReview(
    @Param('reviewId') reviewId: string,
    @Body() body: { replyComment: string }
  ) {
    return this.reviewsService.replyToReview(reviewId, body.replyComment);
  }

  @Post('reviews/:reviewId/flag')
  async flagReview(
    @Param('reviewId') reviewId: string,
    @Body() body: { reason: string }
  ) {
    return this.reviewsService.flagReview(reviewId, body.reason);
  }

  @Post('reviews/:reviewId/notes')
  async addReviewNote(
    @Param('reviewId') reviewId: string,
    @Body() body: { userId: string; content: string }
  ) {
    return this.reviewsService.addReviewNote(reviewId, body.userId, body.content);
  }

  @Get('organizations/:orgId/snippets')
  async getSnippets(@Param('orgId') orgId: string) {
    return this.reviewsService.getSnippets(orgId);
  }

  @Post('organizations/:orgId/snippets')
  async createSnippet(
    @Param('orgId') orgId: string,
    @Body() body: { title: string; content: string }
  ) {
    return this.reviewsService.createSnippet(orgId, body.title, body.content);
  }
}
