import { Controller, Post, Body, Res, Req, UseGuards, Get, Query, Inject } from '@nestjs/common';
import { AgentService } from './agent.service';
import { AgentPermissionGuard } from './guards/agent-permission.guard';
import { Response } from 'express';

import { AuthGuard } from '../../guards/auth.guard';

@Controller('api/agent')
@UseGuards(AuthGuard)
export class AgentController {

  constructor(
    @Inject(AgentService) private readonly agentService: AgentService
  ) {}

  @Post('chat')
  @UseGuards(AgentPermissionGuard)
  async chatStream(@Body() body: any, @Res() res: Response, @Req() req: any) {
    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();

    const userRole = req.userRole || 'analyst';

    const stream = this.agentService.chatStream({
      orgId: body.orgId,
      userId: body.userId,
      userRole,
      message: body.message,
      history: body.history || []
    });

    try {
      for await (const chunk of stream) {
        res.write(`data: ${JSON.stringify(chunk)}\n\n`);
      }
    } catch (err: any) {
      res.write(`data: ${JSON.stringify({ type: 'content', content: `\n\n⚠️ Stream Error: ${err.message}` })}\n\n`);
    } finally {
      res.end();
    }
  }

  @Get('history')
  async getHistory(@Query('orgId') orgId: string, @Query('userId') userId: string, @Query('sessionId') sessionId?: string) {
    if (!orgId || !userId) {
      return { isPaid: false, history: [] };
    }
    return this.agentService.getChatHistory(orgId, userId, sessionId);
  }
}
