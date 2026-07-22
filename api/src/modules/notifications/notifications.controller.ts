import {
  Controller,
  Get,
  Patch,
  Post,
  Param,
  Query,
  Req,
  Inject,
  UnauthorizedException,
} from '@nestjs/common';
import { Request } from 'express';
import { auth } from '../../auth';
import { NotificationsService } from './notifications.service';

import { UseGuards } from '@nestjs/common';
import { AuthGuard } from '../../guards/auth.guard';

@Controller('api/notifications')
@UseGuards(AuthGuard)
export class NotificationsController {

  constructor(
    @Inject(NotificationsService) private readonly notificationsService: NotificationsService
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

  @Get()
  async getNotifications(
    @Req() req: Request,
    @Query('userId') userId?: string,
    @Query('orgId') orgId?: string,
    @Query('organizationId') organizationId?: string,
    @Query('filter') filter?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('status') status?: string
  ) {
    const user = await this.getAuthUser(req);
    const targetUserId = user?.id || userId;
    const targetOrgId = orgId || organizationId;

    if (!targetUserId && !targetOrgId) {
      throw new UnauthorizedException('Authentication required.');
    }

    if (page || limit) {
      const p = page ? parseInt(page, 10) : 1;
      const l = limit ? parseInt(limit, 10) : 10;
      return this.notificationsService.getNotificationsPaginated(targetUserId, targetOrgId, filter, p, l, status);
    }

    return this.notificationsService.getNotifications(targetUserId, targetOrgId, filter, status);
  }

  @Patch(':id/read')
  @Post(':id/read')
  async markAsRead(@Param('id') id: string) {
    await this.notificationsService.markAsRead(id);
    return { success: true };
  }

  @Patch(':id/archive')
  @Post(':id/archive')
  async archiveNotification(@Param('id') id: string) {
    await this.notificationsService.archiveNotification(id);
    return { success: true };
  }

  @Post('clear')
  @Post('archive-all')
  async clearAll(
    @Req() req: Request,
    @Query('userId') userId?: string,
    @Query('orgId') orgId?: string,
    @Query('organizationId') organizationId?: string
  ) {
    const user = await this.getAuthUser(req);
    const targetUserId = user?.id || userId;
    const targetOrgId = orgId || organizationId;

    if (!targetUserId && !targetOrgId) {
      throw new UnauthorizedException('Authentication required.');
    }

    await this.notificationsService.clearAll(targetUserId, targetOrgId);
    return { success: true };
  }

  @Post('read-all')
  async readAll(
    @Req() req: Request,
    @Query('userId') userId?: string,
    @Query('orgId') orgId?: string,
    @Query('organizationId') organizationId?: string
  ) {
    const user = await this.getAuthUser(req);
    const targetUserId = user?.id || userId;
    const targetOrgId = orgId || organizationId;

    if (!targetUserId && !targetOrgId) {
      throw new UnauthorizedException('Authentication required.');
    }

    await this.notificationsService.readAll(targetUserId, targetOrgId);
    return { success: true };
  }
}
