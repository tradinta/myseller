import {
  Controller,
  Get,
  Post,
  Param,
  Body,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { prisma } from '../../auth';


function isTicketMessage(msg: any): boolean {
  if (!msg || !msg.content) return false;
  const text = msg.content;
  return (
    msg.senderId === 'platform-moderator' ||
    text.startsWith('[') ||
    text.includes('Support Case') ||
    text.includes('Platform Moderator')
  );
}

@Controller('api/moderator')
export class ModeratorTicketsController {
  @Get('tickets')
  async getTickets() {
    try {
      const conversations = await prisma.conversation.findMany({
        where: {
          isModeratorTicket: true
        },
        include: {
          buyer: true,
          organization: true,
          messages: {
            orderBy: { createdAt: 'desc' },
          },
        },
        orderBy: { updatedAt: 'desc' }
      });

      return conversations.map((conv: any) => {
        // Find the last ticket-specific message
        const ticketMsg = conv.messages.find((m: any) => isTicketMessage(m)) || conv.messages[0];
        const isResolved = conv.isResolved;

        return {
          id: conv.id,
          user: conv.buyer ? conv.buyer.name : (conv.organization ? `${conv.organization.name} (Seller)` : 'Storefront Seller'),
          shop: conv.organization ? conv.organization.name : 'Platform Support',
          subject: ticketMsg ? ticketMsg.content : 'New platform support case.',
          status: isResolved ? 'resolved' : 'open',
          createdAt: new Date(conv.createdAt).toLocaleDateString('en-US', {
            month: 'short',
            day: '2-digit',
            year: 'numeric',
          }),
        };
      });
    } catch (err: any) {
      throw new BadRequestException(`Failed to retrieve tickets: ${err.message}`);
    }
  }

  @Get('seller-tickets/:orgId')
  async getSellerTickets(@Param('orgId') orgId: string) {
    try {
      const conversations = await prisma.conversation.findMany({
        where: {
          organizationId: orgId,
          isModeratorTicket: true
        },
        include: {
          buyer: true,
          messages: {
            orderBy: { createdAt: 'asc' },
          },
        },
        orderBy: { updatedAt: 'desc' }
      });

      return conversations.map((conv: any) => {
        const isResolved = conv.isResolved;
        const ticketMessages = conv.messages.filter((m: any) => isTicketMessage(m));
        const firstTicketMsg = ticketMessages[0] || conv.messages[0];

        return {
          id: conv.id,
          title: firstTicketMsg?.content?.substring(0, 80) || 'Support Case Thread',
          topic: 'Platform Support',
          status: isResolved ? 'Resolved' : 'Action Needed',
          updatedAt: new Date(conv.updatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          messages: (ticketMessages.length > 0 ? ticketMessages : conv.messages).map((m: any) => ({
            id: m.id,
            sender: m.senderId === 'platform-moderator' ? 'agent' : 'user',
            name: m.senderId === 'platform-moderator' ? 'Platform Moderator' : (conv.buyer?.name || 'Seller'),
            avatar: m.senderId === 'platform-moderator' 
              ? 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=100&h=100&q=80'
              : 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=100&h=100&q=80',
            time: new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            content: m.content
          }))
        };
      });
    } catch (err: any) {
      throw new BadRequestException(`Failed to retrieve seller tickets: ${err.message}`);
    }
  }

  @Post('create-ticket')
  async createTicket(@Body() body: { orgId: string; title: string; topic?: string; description: string; userId?: string }) {
    if (!body.orgId || !body.description) {
      throw new BadRequestException('Organization ID and ticket description are required');
    }

    try {
      let buyerId = body.userId;
      if (!buyerId) {
        const member = await prisma.member.findFirst({
          where: { organizationId: body.orgId }
        });
        buyerId = member?.userId || 'seller_user';
      }

      // Check if conversation already exists for this (organizationId, buyerId)
      let conversation = await prisma.conversation.findFirst({
        where: {
          organizationId: body.orgId,
          buyerId
        }
      });

      if (!conversation) {
        conversation = await prisma.conversation.create({
          data: {
            organizationId: body.orgId,
            buyerId,
            isModeratorTicket: true
          }
        });
      } else {
        await prisma.conversation.update({
          where: { id: conversation.id },
          data: { isModeratorTicket: true }
        });
      }

      const fullContent = body.title ? `[${body.topic || 'General Help'}] ${body.title}: ${body.description}` : body.description;

      const message = await prisma.chatMessage.create({
        data: {
          conversationId: conversation.id,
          senderId: buyerId,
          senderType: 'SELLER',
          content: fullContent
        }
      });

      await prisma.conversation.update({
        where: { id: conversation.id },
        data: { updatedAt: new Date() }
      });

      return {
        success: true,
        ticket: {
          id: conversation.id,
          title: body.title || 'Support Case',
          topic: body.topic || 'General Help',
          status: 'Action Needed',
          updatedAt: 'Just now',
          messages: [
            {
              id: message.id,
              sender: 'user',
              name: 'Seller',
              avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=100&h=100&q=80',
              time: 'Just now',
              content: message.content
            }
          ]
        }
      };
    } catch (err: any) {
      throw new BadRequestException(`Failed to create ticket: ${err.message}`);
    }
  }

  @Post('tickets/:id/resolve')
  async resolveTicket(@Param('id') id: string) {
    const conv = await prisma.conversation.findUnique({ where: { id } });
    if (!conv) {
      throw new NotFoundException('Conversation not found');
    }

    const resolvedIds = getResolvedTicketIds();
    const isResolved = resolvedIds.includes(id);
    let nextIds: string[];

    if (isResolved) {
      nextIds = resolvedIds.filter((tid) => tid !== id);
    } else {
      nextIds = [...resolvedIds, id];
    }

    saveResolvedTicketIds(nextIds);
    return { success: true, status: isResolved ? 'open' : 'resolved' };
  }

  @Get('tickets/:id/messages')
  async getTicketMessages(@Param('id') id: string) {
    try {
      const messages = await prisma.chatMessage.findMany({
        where: { conversationId: id },
        orderBy: { createdAt: 'asc' },
      });

      // Filter out customer store order chats (e.g. shipping updates, order receipts, buyer chats)
      // A moderator ticket thread only includes messages sent to/from platform-moderator or ticket-tagged messages
      const ticketMessages = messages.filter((msg: any) => isTicketMessage(msg));
      const finalMessages = ticketMessages.length > 0 ? ticketMessages : messages;

      return finalMessages.map((msg: any) => ({
        id: msg.id,
        sender: msg.senderId === 'platform-moderator' ? 'Platform Moderator' : (msg.senderType === 'BUYER' ? 'Buyer' : 'Seller'),
        text: msg.content,
        date: new Date(msg.createdAt).toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        }),
      }));
    } catch (err: any) {
      throw new BadRequestException(`Failed to retrieve messages: ${err.message}`);
    }
  }

  @Post('tickets/:id/messages')
  async sendTicketReply(
    @Param('id') id: string,
    @Body() body: { text: string; senderType?: string; senderId?: string }
  ) {
    if (!body.text) {
      throw new BadRequestException('Message text is required');
    }

    try {
      const senderId = body.senderId || 'platform-moderator';
      const senderType = body.senderType || (senderId === 'platform-moderator' ? 'SELLER' : 'BUYER');

      // Make sure this conversation is registered in moderator tickets
      await prisma.conversation.update({
        where: { id },
        data: { isModeratorTicket: true }
      });

      const chatMessage = await prisma.chatMessage.create({
        data: {
          conversationId: id,
          senderId,
          senderType: senderType as any,
          content: body.text,
        },
      });

      await prisma.conversation.update({
        where: { id },
        data: { updatedAt: new Date() }
      });

      return {
        success: true,
        message: {
          id: chatMessage.id,
          sender: senderId === 'platform-moderator' ? 'Platform Moderator' : 'Seller',
          text: chatMessage.content,
          date: new Date(chatMessage.createdAt).toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
          }),
        },
      };
    } catch (err: any) {
      throw new BadRequestException(`Failed to send message: ${err.message}`);
    }
  }
}
