import { Injectable, BadRequestException, Inject } from '@nestjs/common';
import { prisma } from '../../auth';
import { NotificationsService } from '../notifications/notifications.service';

@Injectable()
export class ReviewsService {
  constructor(
    @Inject(NotificationsService) private readonly notificationsService: NotificationsService
  ) {}

  async getPurchaseStatus(productId: string, userId?: string) {
    if (!userId) {
      return { purchased: false, purchaseDate: null, alreadyRated: false };
    }
    try {
      const existingReview = await prisma.review.findUnique({
        where: {
          userId_productId: {
            userId,
            productId,
          },
        },
      });

      const order = await prisma.order.findFirst({
        where: {
          userId,
          paymentStatus: { in: ['paid', 'refunded'] },
          items: {
            some: {
              productId,
            },
          },
        },
        orderBy: {
          createdAt: 'desc',
        },
      });

      return {
        purchased: !!order,
        purchaseDate: order ? order.createdAt : null,
        alreadyRated: !!existingReview,
      };
    } catch (err: any) {
      return { purchased: false, purchaseDate: null, alreadyRated: false };
    }
  }

  async getProductReviews(productId: string, userId?: string) {
    try {
      const reviews = await prisma.review.findMany({
        where: { productId },
        include: {
          user: {
            select: {
              name: true,
              image: true,
            },
          },
          reactions: true,
        },
        orderBy: {
          createdAt: 'desc',
        },
      });

      return reviews.map((r) => {
        const likes = r.reactions.filter((rx) => rx.type === 'LIKE').length;
        const dislikes = r.reactions.filter((rx) => rx.type === 'DISLIKE').length;
        const userReaction = userId ? r.reactions.find((rx) => rx.userId === userId)?.type || null : null;

        return {
          id: r.id,
          rating: r.rating,
          comment: r.comment,
          imageUrl: r.imageUrl,
          isVerified: r.isVerified,
          purchaseDetails: r.purchaseDetails,
          createdAt: r.createdAt,
          userName: r.user?.name || 'Anonymous User',
          userImage: r.user?.image || null,
          likes,
          dislikes,
          userReaction,
          replyComment: r.replyComment,
          replyCreatedAt: r.replyCreatedAt,
        };
      });
    } catch (err: any) {
      console.error('Failed to fetch reviews:', err);
      throw new BadRequestException(`Failed to retrieve reviews: ${err.message}`);
    }
  }

  async createReview(productId: string, userId: string, rating: number, comment: string, imageUrl?: string) {
    if (!userId) {
      throw new BadRequestException('userId is required');
    }
    if (!rating || rating < 1 || rating > 5) {
      throw new BadRequestException('Rating must be between 1 and 5');
    }
    if (!comment) {
      throw new BadRequestException('Comment is required');
    }

    // Verify user exists
    const userExists = await prisma.user.findUnique({
      where: { id: userId },
    });
    if (!userExists) {
      throw new BadRequestException('User not found');
    }

    // Double rating check
    const existing = await prisma.review.findUnique({
      where: {
        userId_productId: {
          userId,
          productId,
        },
      },
    });
    if (existing) {
      throw new BadRequestException('You have already rated this product');
    }

    // Verified purchase check
    const paidOrder = await prisma.order.findFirst({
      where: {
        userId,
        paymentStatus: { in: ['paid', 'refunded'] },
        items: {
          some: {
            productId,
          },
        },
      },
    });
    const isVerified = !!paidOrder;

    try {
      const newReview = await prisma.review.create({
        data: {
          productId,
          userId,
          rating: Number(rating),
          comment,
          imageUrl: imageUrl || null,
          isVerified,
          purchaseDetails: isVerified ? 'Verified Purchase' : null,
        },
        include: {
          user: {
            select: {
              name: true,
              image: true,
            },
          },
        },
      });

      // Emit rich notification to the seller/organization
      try {
        const product = await prisma.product.findUnique({
          where: { id: productId },
        });
        if (product && product.organizationId) {
          const truncatedComment = comment.length > 60 ? comment.substring(0, 57) + '...' : comment;
          await this.notificationsService.createNotification({
            organizationId: product.organizationId,
            title: `New Product Rating`,
            body: `You received a ${rating}-star rating on "${product.title}": "${truncatedComment}"`,
            type: 'rating',
            actionUrl: `/store/reviews`,
            actionLabel: `View Review`,
            metadata: {
              productId,
              rating: Number(rating),
              comment: truncatedComment,
            },
          });
        }
      } catch (errNotif: any) {
        console.error('Failed to dispatch rating notification:', errNotif.message);
      }

      return {
        success: true,
        review: {
          id: newReview.id,
          rating: newReview.rating,
          comment: newReview.comment,
          imageUrl: newReview.imageUrl,
          isVerified: newReview.isVerified,
          purchaseDetails: newReview.purchaseDetails,
          createdAt: newReview.createdAt,
          userName: newReview.user?.name || 'Anonymous User',
          userImage: newReview.user?.image || null,
          likes: 0,
          dislikes: 0,
          userReaction: null,
        },
      };
    } catch (err: any) {
      console.error('Failed to create review:', err);
      throw new BadRequestException(`Failed to submit review: ${err.message}`);
    }
  }

  async reactToReview(reviewId: string, userId: string, type: 'LIKE' | 'DISLIKE' | null) {
    if (!userId) {
      throw new BadRequestException('userId is required');
    }

    // Verify review exists
    const reviewExists = await prisma.review.findUnique({
      where: { id: reviewId },
    });
    if (!reviewExists) {
      throw new BadRequestException('Review not found');
    }

    const existingReaction = await prisma.reviewReaction.findUnique({
      where: {
        reviewId_userId: {
          reviewId,
          userId,
        },
      },
    });

    try {
      if (!type) {
        if (existingReaction) {
          await prisma.reviewReaction.delete({
            where: { id: existingReaction.id },
          });
        }
      } else {
        if (existingReaction) {
          if (existingReaction.type === type) {
            await prisma.reviewReaction.delete({
              where: { id: existingReaction.id },
            });
          } else {
            await prisma.reviewReaction.update({
              where: { id: existingReaction.id },
              data: { type },
            });
          }
        } else {
          await prisma.reviewReaction.create({
            data: {
              reviewId,
              userId,
              type,
            },
          });
        }
      }

      const reactions = await prisma.reviewReaction.findMany({
        where: { reviewId },
      });

      const likes = reactions.filter((rx) => rx.type === 'LIKE').length;
      const dislikes = reactions.filter((rx) => rx.type === 'DISLIKE').length;
      const currentReaction = reactions.find((rx) => rx.userId === userId)?.type || null;

      return {
        success: true,
        likes,
        dislikes,
        userReaction: currentReaction,
      };
    } catch (err: any) {
      console.error('Failed to react to review:', err);
      throw new BadRequestException(`Failed to process reaction: ${err.message}`);
    }
  }

  async replyToReview(reviewId: string, replyComment: string) {
    if (!replyComment) {
      throw new BadRequestException('replyComment is required');
    }
    try {
      const updated = await prisma.review.update({
        where: { id: reviewId },
        data: {
          replyComment,
          replyCreatedAt: new Date(),
          status: 'replied',
        },
        include: {
          product: true,
        },
      });

      // Notify the buyer who wrote the review
      try {
        const truncatedReply = replyComment.length > 60 ? replyComment.substring(0, 57) + '...' : replyComment;
        await this.notificationsService.createNotification({
          userId: updated.userId,
          title: `Store Replied to Your Review`,
          body: `Store replied to your review on "${updated.product.title}": "${truncatedReply}"`,
          type: 'reply',
          actionUrl: `/profile/inbox`,
          actionLabel: `View Reply`,
          metadata: {
            reviewId,
            replyComment: truncatedReply,
            productId: updated.productId,
          },
        });
      } catch (errNotif: any) {
        console.error('Failed to dispatch reply notification:', errNotif.message);
      }

      return { success: true, review: updated };
    } catch (err: any) {
      console.error('Failed to reply to review in DB:', err.message);
      throw new BadRequestException(`Failed to save reply: ${err.message}`);
    }
  }

  async flagReview(reviewId: string, reason: string) {
    if (!reason) {
      throw new BadRequestException('reason is required');
    }
    try {
      const updated = await prisma.review.update({
        where: { id: reviewId },
        data: {
          status: 'flagged',
          flaggedReason: reason,
        },
      });
      return { success: true, review: updated };
    } catch (err: any) {
      console.error('Failed to flag review in DB:', err.message);
      throw new BadRequestException(`Failed to flag review: ${err.message}`);
    }
  }

  async addReviewNote(reviewId: string, userId: string, content: string) {
    if (!userId || !content) {
      throw new BadRequestException('userId and content are required');
    }
    try {
      const note = await prisma.reviewNote.create({
        data: {
          reviewId,
          userId,
          content,
        },
        include: {
          user: {
            select: { name: true },
          },
        },
      });
      return { success: true, note };
    } catch (err: any) {
      console.error('Failed to add review note in DB:', err.message);
      throw new BadRequestException(`Failed to add review note: ${err.message}`);
    }
  }

  async getSnippets(orgId: string) {
    try {
      const snippets = await prisma.reviewSnippet.findMany({
        where: { organizationId: orgId },
        orderBy: { createdAt: 'desc' },
      });
      return snippets;
    } catch (err: any) {
      console.error('Failed to list snippets in DB:', err.message);
      return [];
    }
  }

  async createSnippet(orgId: string, title: string, content: string) {
    if (!title || !content) {
      throw new BadRequestException('title and content are required');
    }
    try {
      const snippet = await prisma.reviewSnippet.create({
        data: {
          organizationId: orgId,
          title,
          content,
        },
      });
      return { success: true, snippet };
    } catch (err: any) {
      console.error('Failed to create snippet in DB:', err.message);
      throw new BadRequestException(`Failed to create snippet: ${err.message}`);
    }
  }
  async getUserReviews(userId: string, page = 1, limit = 10) {
    if (!userId) {
      throw new BadRequestException('userId is required');
    }
    const skip = (page - 1) * limit;

    try {
      const [reviews, total] = await Promise.all([
        prisma.review.findMany({
          where: { userId },
          include: {
            product: {
              select: {
                id: true,
                title: true,
                media: true,
                organization: {
                  select: {
                    name: true,
                  },
                },
              },
            },
            reactions: true,
          },
          orderBy: {
            createdAt: 'desc',
          },
          skip,
          take: limit,
        }),
        prisma.review.count({
          where: { userId },
        }),
      ]);

      const items = await Promise.all(reviews.map(async (r) => {
        const likes = r.reactions.filter((rx) => rx.type === 'LIKE').length;
        const dislikes = r.reactions.filter((rx) => rx.type === 'DISLIKE').length;

        // Find related order ID
        const matchingOrder = await prisma.order.findFirst({
          where: {
            userId,
            items: {
              some: {
                productId: r.productId,
              },
            },
          },
          select: {
            id: true,
          },
          orderBy: {
            createdAt: 'desc',
          },
        });

        return {
          id: r.id,
          rating: r.rating,
          comment: r.comment,
          imageUrl: r.imageUrl,
          isVerified: r.isVerified,
          purchaseDetails: r.purchaseDetails,
          createdAt: r.createdAt,
          replyComment: r.replyComment,
          replyCreatedAt: r.replyCreatedAt,
          likes,
          dislikes,
          product: r.product,
          orderId: matchingOrder ? matchingOrder.id : null,
        };
      }));

      return {
        items,
        total,
        page,
        limit,
        pages: Math.ceil(total / limit),
      };
    } catch (err: any) {
      console.error('Failed to get user reviews:', err);
      throw new BadRequestException(`Failed to retrieve user reviews: ${err.message}`);
    }
  }
}
