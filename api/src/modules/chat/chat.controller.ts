import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  Req,
  Inject,
  UnauthorizedException,
  BadRequestException,
} from '@nestjs/common';
import { Request } from 'express';
import { auth } from '../../auth';
import { ChatService } from './chat.service';

import { UseGuards } from '@nestjs/common';
import { AuthGuard } from '../../guards/auth.guard';

@Controller('api/chat')
@UseGuards(AuthGuard)
export class ChatController {

  constructor(
    @Inject(ChatService) private readonly chatService: ChatService
  ) {}

  private async getAuthUser(req: Request) {
    const headers = new Headers();
    if (req.headers.cookie) {
      headers.set('cookie', req.headers.cookie as string);
    }
    if (req.headers.authorization) {
      headers.set('authorization', req.headers.authorization as string);
    }

    try {
      const session = await auth.api.getSession({ headers });
      return session?.user || null;
    } catch {
      return null;
    }
  }

  // 1. Get or create conversation (Buyer-initiated)
  @Post('conversations')
  async getOrCreateConversation(
    @Req() req: Request,
    @Body() body: { organizationId: string }
  ) {
    const user = await this.getAuthUser(req);
    if (!user) {
      throw new UnauthorizedException('Authentication required');
    }
    if (!body.organizationId) {
      throw new BadRequestException('organizationId is required');
    }

    return this.chatService.getOrCreateConversation(user.id, body.organizationId);
  }

  // 2. List conversations
  @Get('conversations')
  async listConversations(
    @Req() req: Request,
    @Query('orgId') orgId?: string
  ) {
    const user = await this.getAuthUser(req);
    if (!user) {
      throw new UnauthorizedException('Authentication required');
    }

    return this.chatService.listConversations(user.id, orgId);
  }

  // 3. List messages in conversation
  @Get('conversations/:id/messages')
  async listMessages(
    @Req() req: Request,
    @Param('id') conversationId: string
  ) {
    const user = await this.getAuthUser(req);
    if (!user) {
      throw new UnauthorizedException('Authentication required');
    }

    return this.chatService.listMessages(conversationId);
  }

  // 4. Send message
  @Post('messages')
  async sendMessage(
    @Req() req: Request,
    @Body() body: {
      conversationId: string;
      content?: string;
      fileUrl?: string;
      fileName?: string;
      fileType?: string;
      fileSize?: number;
      role?: 'BUYER' | 'SELLER';
      orgId?: string;
    }
  ) {
    const user = await this.getAuthUser(req);
    if (!user) {
      throw new UnauthorizedException('Authentication required');
    }

    const senderType = body.role || (body.orgId ? 'SELLER' : 'BUYER');
    // If sender is seller, they send as the organization ID or the staff user.
    // For database records, we save user.id as senderId so we know exactly who typed it.
    return this.chatService.sendMessage(user.id, senderType, body);
  }

  // 5. Mark conversation as read
  @Post('conversations/:id/read')
  async markAsRead(
    @Req() req: Request,
    @Param('id') conversationId: string,
    @Body() body: { role: 'BUYER' | 'SELLER' }
  ) {
    const user = await this.getAuthUser(req);
    if (!user) {
      throw new UnauthorizedException('Authentication required');
    }

    const role = body.role || 'BUYER';
    return this.chatService.markAsRead(conversationId, user.id, role);
  }

  // 6. Get buyer order history (accessed by seller/organization)
  @Get('conversations/:id/buyer-orders')
  async getBuyerOrders(
    @Req() req: Request,
    @Param('id') conversationId: string,
    @Query('buyerId') queryBuyerId?: string,
    @Query('orgId') queryOrgId?: string
  ) {
    const user = await this.getAuthUser(req);
    if (!user) {
      throw new UnauthorizedException('Authentication required');
    }

    // Load conversation to read buyerId and organizationId
    // If query params are provided, we verify/fallback
    let buyerId = queryBuyerId;
    let organizationId = queryOrgId;

    if (!buyerId || !organizationId) {
      const conversation = await this.chatService.listConversations(user.id, queryOrgId);
      const activeConv = conversation.find(c => c.id === conversationId);
      if (!activeConv) {
        throw new NotFoundException('Conversation not found or access denied');
      }
      buyerId = activeConv.buyerId;
      organizationId = activeConv.organizationId;
    }

    return this.chatService.getBuyerOrdersWithSeller(buyerId, organizationId);
  }

  // 7. Get counterpart presence state
  @Get('presence/:userId')
  async getUserPresence(
    @Req() req: Request,
    @Param('userId') userId: string
  ) {
    const user = await this.getAuthUser(req);
    if (!user) {
      throw new UnauthorizedException('Authentication required');
    }

    return this.chatService.getUserPresence(userId);
  }

  // 8. Get organization presence state
  @Get('presence/org/:orgId')
  async getOrgPresence(
    @Req() req: Request,
    @Param('orgId') orgId: string
  ) {
    const user = await this.getAuthUser(req);
    if (!user) {
      throw new UnauthorizedException('Authentication required');
    }

    return this.chatService.getOrganizationPresence(orgId);
  }
}

// Quick helper to resolve missing import
class NotFoundException extends Error {}
