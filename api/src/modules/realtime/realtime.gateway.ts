import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayInit,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  ConnectedSocket,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Logger } from '@nestjs/common';
import { auth, prisma } from '../../auth';

@WebSocketGateway({
  cors: {
    origin: ['http://localhost:3000', 'http://localhost:3002', 'http://localhost:3003', 'http://localhost:3004'],
    credentials: true,
  },
  transports: ['websocket', 'polling'],
})
export class RealtimeGateway
  implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect
{
  private readonly logger = new Logger(RealtimeGateway.name);
  private static instance: RealtimeGateway | null = null;

  static getInstance(): RealtimeGateway | null {
    return RealtimeGateway.instance;
  }

  @WebSocketServer()
  server!: Server;

  afterInit(server: Server) {
    RealtimeGateway.instance = this;
    this.logger.log('Realtime WebSocket Gateway initialized successfully.');
  }

  async handleConnection(client: Socket) {
    const rawHeaders = client.handshake.headers;
    const headers = new Headers();
    if (rawHeaders.cookie) {
      headers.set('cookie', rawHeaders.cookie as string);
    }
    if (rawHeaders.authorization) {
      headers.set('authorization', rawHeaders.authorization as string);
    }

    try {
      const session = await auth.api.getSession({ headers });
      if (!session || !session.user) {
        this.logger.warn(`Rejected WS connection from ${client.id}: Unauthorized session.`);
        client.disconnect(true);
        return;
      }

      client.data.userId = session.user.id;
      client.data.email = session.user.email;
      client.data.name = session.user.name;

      await client.join(`user:${session.user.id}`);
      this.logger.log(`Client ${client.id} authenticated as User ${session.user.id} and joined user room.`);

      if (session.user.email.endsWith('@myseller.com') || session.user.email.endsWith('@myseller.store')) {
        await client.join('moderators');
        this.logger.log(`Client ${client.id} joined moderators room.`);
      }


      // Query database for all organizations this user belongs to
      const memberships = await prisma.member.findMany({
        where: { userId: session.user.id }
      });
      for (const membership of memberships) {
        await client.join(`org:${membership.organizationId}`);
        this.logger.log(`Client ${client.id} joined organization room org:${membership.organizationId}.`);
      }

      // Mark user presence as online
      await prisma.userPresence.upsert({
        where: { userId: session.user.id },
        update: { isOnline: true, lastSeen: new Date() },
        create: { userId: session.user.id, isOnline: true, lastSeen: new Date() }
      }).catch(err => this.logger.error(`Failed to update presence to online: ${err.message}`));

      // Broadcast presence state
      this.server.emit('presence:status', {
        userId: session.user.id,
        isOnline: true,
        lastSeen: new Date()
      });

    } catch (err: any) {
      this.logger.error(`WS connection handshake validation error: ${err.message}`);
      client.disconnect(true);
    }
  }

  async handleDisconnect(client: Socket) {
    const userId = client.data.userId;
    this.logger.log(`Client disconnected from gateway: ${client.id} (User: ${userId})`);

    if (userId) {
      const now = new Date();
      // Mark user presence as offline
      await prisma.userPresence.upsert({
        where: { userId },
        update: { isOnline: false, lastSeen: now },
        create: { userId, isOnline: false, lastSeen: now }
      }).catch(err => this.logger.error(`Failed to update presence to offline: ${err.message}`));

      // Broadcast presence state
      this.server.emit('presence:status', {
        userId,
        isOnline: false,
        lastSeen: now
      });
    }
  }

  // Handle client joining a specific chat conversation room
  @SubscribeMessage('chat:join')
  async handleJoinConversation(
    @ConnectedSocket() client: Socket,
    payload: { conversationId: string }
  ) {
    if (payload?.conversationId) {
      await client.join(`conversation:${payload.conversationId}`);
      this.logger.log(`Client ${client.id} joined conversation room: conversation:${payload.conversationId}`);
    }
  }

  // Handle typing indicator events
  @SubscribeMessage('chat:typing')
  handleTyping(
    @ConnectedSocket() client: Socket,
    payload: { conversationId: string; isTyping: boolean }
  ) {
    if (payload?.conversationId) {
      client.to(`conversation:${payload.conversationId}`).emit('chat:typing', {
        conversationId: payload.conversationId,
        userId: client.data.userId,
        isTyping: payload.isTyping,
      });
    }
  }

  sendToUser(userId: string, event: string, payload: any) {
    this.server.to(`user:${userId}`).emit(event, payload);
    this.logger.log(`Dispatched realtime event "${event}" to room "user:${userId}".`);
  }

  sendToOrg(orgId: string, event: string, payload: any) {
    this.server.to(`org:${orgId}`).emit(event, payload);
    this.logger.log(`Dispatched realtime event "${event}" to room "org:${orgId}".`);
  }

  sendToOrder(orderId: string, event: string, payload: any) {
    this.server.to(`order:${orderId}`).emit(event, payload);
    this.logger.log(`Dispatched realtime event "${event}" to room "order:${orderId}".`);
  }
}
