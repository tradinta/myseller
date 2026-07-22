import {
  Controller,
  Get,
  Post,
  Param,
  Body,
  BadRequestException,
  NotFoundException,
  Inject,
} from '@nestjs/common';
import { prisma } from '../../auth';
import { NotificationsService } from '../notifications/notifications.service';

import { UseGuards } from '@nestjs/common';
import { AuthGuard } from '../../guards/auth.guard';
import { RolesGuard } from '../../guards/roles.guard';
import { Roles } from '../../guards/roles.decorator';

@Controller('api/moderator')
@UseGuards(AuthGuard, RolesGuard)
@Roles('moderator', 'admin')
export class ModeratorComplianceController {

  constructor(
    @Inject(NotificationsService) private readonly notificationsService: NotificationsService
  ) {}

  @Get('reports')
  async getReports() {
    return await prisma.report.findMany({ orderBy: { createdAt: 'desc' } });
  }

  @Post('reports/:id/resolve')
  async resolveReport(
    @Param('id') id: string,
    @Body() body: { action: 'suspend' | 'remove' | 'dismiss'; notes: string }
  ) {
    const { action, notes } = body;
    if (!action) {
      throw new BadRequestException('Resolution action is required');
    }

    const report = await prisma.report.findUnique({ where: { id } });
    if (!report) {
      throw new NotFoundException('Report not found');
    }

    await prisma.report.update({
      where: { id },
      data: {
        status: 'resolved',
        notes: notes || '',
      }
    });

    return { success: true, status: 'resolved' };
  }

  @Get('kyc')
  async getKyc() {
    try {
      const requests = await prisma.kycRequest.findMany({
        include: { organization: true },
        orderBy: { submittedAt: 'desc' },
      });

      return requests.map((req) => {
        const docsList: string[] = [];
        if (req.entityType === 'individual') {
          docsList.push('KRA PIN', 'ID Front', 'ID Back');
        } else {
          docsList.push('KRA PIN', 'Cert. of Inc.', 'CR12');
        }

        const submittedDate = req.submittedAt
          ? new Date(req.submittedAt).toLocaleDateString('en-US', {
              month: 'short',
              day: '2-digit',
              year: 'numeric',
            }) + ', ' + new Date(req.submittedAt).toLocaleTimeString('en-US', {
              hour: '2-digit',
              minute: '2-digit',
            })
          : 'Unknown';

        return {
          id: req.id,
          orgId: req.organizationId,
          name: req.legalName || req.companyName || req.organization.name,
          type: req.entityType,
          docs: docsList,
          submitted: submittedDate,
          status: req.status,
          rejectReason: req.rejectReason || null,
          rejectNotes: req.rejectNotes || null,
          metadata: {
            entityType: req.entityType === 'company' ? 'Registered Company' : 'Individual',
            companyName: req.companyName || undefined,
            legalName: req.legalName || undefined,
            registrationNumber: req.companyRegNo || undefined,
            nationalId: req.nationalId || undefined,
            kraPin: req.kraPin || undefined,
            files: req.files,
          },
        };
      });
    } catch (err: any) {
      throw new BadRequestException(`Failed to retrieve KYC verifications: ${err.message}`);
    }
  }

  @Get('kyc/:id')
  async getKycById(@Param('id') id: string) {
    try {
      const req = await prisma.kycRequest.findUnique({
        where: { id },
        include: { organization: true },
      });

      if (!req) {
        throw new NotFoundException('Verification request not found.');
      }

      const docsList: string[] = [];
      if (req.entityType === 'individual') {
        docsList.push('KRA PIN', 'ID Front', 'ID Back');
      } else {
        docsList.push('KRA PIN', 'Cert. of Inc.', 'CR12');
      }

      const submittedDate = req.submittedAt
        ? new Date(req.submittedAt).toLocaleDateString('en-US', {
            month: 'short',
            day: '2-digit',
            year: 'numeric',
          }) + ', ' + new Date(req.submittedAt).toLocaleTimeString('en-US', {
            hour: '2-digit',
            minute: '2-digit',
          })
        : 'Unknown';

      return {
        id: req.id,
        orgId: req.organizationId,
        name: req.legalName || req.companyName || req.organization.name,
        type: req.entityType,
        docs: docsList,
        submitted: submittedDate,
        status: req.status,
        rejectReason: req.rejectReason || null,
        rejectNotes: req.rejectNotes || null,
        metadata: {
          entityType: req.entityType === 'company' ? 'Registered Company' : 'Individual',
          companyName: req.companyName || undefined,
          legalName: req.legalName || undefined,
          registrationNumber: req.companyRegNo || undefined,
          nationalId: req.nationalId || undefined,
          kraPin: req.kraPin || undefined,
          ownerName: req.ownerName || undefined,
          ownerPhone: req.ownerPhone || undefined,
          ownerEmail: req.ownerEmail || undefined,
          files: req.files,
        },
      };
    } catch (err: any) {
      if (err instanceof NotFoundException || err instanceof BadRequestException) throw err;
      throw new BadRequestException(`Failed to retrieve KYC detail: ${err.message}`);
    }
  }

  @Post('kyc/:id/resolve')
  async resolveKyc(
    @Param('id') id: string,
    @Body() body: { decision: 'approve' | 'reject'; rejectReason?: string; rejectNotes?: string; flagAccount?: boolean }
  ) {
    const { decision, rejectReason, rejectNotes, flagAccount } = body;
    if (!decision) {
      throw new BadRequestException('Decision is required');
    }

    const kycReq = await prisma.kycRequest.findUnique({
      where: { id },
      include: { organization: true },
    });

    if (!kycReq) {
      throw new NotFoundException('Verification request not found');
    }

    const newStatus = decision === 'approve' ? 'verified' : 'rejected';

    // 1. Update KycRequest database record
    await prisma.kycRequest.update({
      where: { id },
      data: {
        status: newStatus,
        resolvedAt: new Date(),
        rejectReason: decision === 'reject' ? rejectReason : null,
        rejectNotes: decision === 'reject' ? rejectNotes : null,
      },
    });

    // 2. Update parent Organization metadata for legacy compatibility
    const org = kycReq.organization;
    let metaObj: any = {};
    if (org.metadata) {
      try {
        metaObj = JSON.parse(org.metadata);
      } catch {}
    }
    metaObj.verified = decision === 'approve';
    metaObj.verificationState = newStatus;
    metaObj.rejectReason = decision === 'reject' ? rejectReason : null;
    metaObj.rejectNotes = decision === 'reject' ? rejectNotes : null;

    await prisma.organization.update({
      where: { id: org.id },
      data: {
        metadata: JSON.stringify(metaObj),
      },
    });

    // 3. Dispatch user notification
    try {
      const ownerMember = await prisma.member.findFirst({
        where: { organizationId: org.id, role: 'owner' },
      });
      const ownerUserId = ownerMember?.userId;

      const title = decision === 'approve' ? 'Store Verification Approved' : 'Store Verification Rejected';
      const bodyMsg = decision === 'approve'
        ? 'Congratulations! Your merchant compliance documents have been verified and payout channels are active.'
        : `Verification failed: ${rejectNotes || 'Details mismatch'}. Please check the verification tab and resubmit details.`;

      await this.notificationsService.createNotification({
        userId: ownerUserId || null,
        organizationId: org.id,
        title,
        body: bodyMsg,
        type: 'system',
        metadata: {
          decision,
          rejectReason,
          rejectNotes,
        },
      });
    } catch (e) {
      console.error('Failed to send notification on KYC resolution:', e);
    }

    if (flagAccount) {
      const reports = getReportsFromFile();
      const newReportId = `REP-KYC-${Date.now().toString().slice(-4)}`;
      reports.push({
        id: newReportId,
        severity: 'HIGH',
        entityType: 'SELLER',
        entityName: org.name,
        entitySub: `ID: ${org.id}`,
        category: 'Suspected KYC Fraud',
        source: 'Compliance Officer',
        confidence: 85,
        age: '1m ago',
        description: `Compliance flag triggered during KYC Verification. Reason: ${rejectReason || 'Unspecified'}. Notes: ${rejectNotes || 'None'}.`,
        status: 'pending',
        notes: '',
      });
      saveReportsToFile(reports);
    }

    return { success: true, status: newStatus };
  }

  @Get('merchants')
  async getMerchants() {
    try {
      const orgs = await prisma.organization.findMany({
        include: {
          members: {
            where: { role: 'owner' },
          },
        },
      });

      const memberUserIds = orgs.map((o) => o.members[0]?.userId).filter(Boolean);
      const owners = await prisma.user.findMany({
        where: { id: { in: memberUserIds } },
      });

      const merchantsList = orgs.map((org) => {
        const ownerMember = org.members[0];
        const ownerUser = owners.find((o) => o.id === ownerMember?.userId);

        let verified = false;
        let verificationState = 'unverified';
        if (org.metadata) {
          try {
            const meta = JSON.parse(org.metadata);
            verified = meta.verified === true || meta.verified === 'true';
            verificationState = meta.verificationState || (verified ? 'verified' : 'unverified');
          } catch {}
        }

        const isSuspended = org.isArchived;

        let status = 'Offline';
        if (isSuspended) {
          status = 'Suspended';
        } else if (verificationState === 'verified') {
          status = 'Active';
        }

        const initials = ownerUser 
          ? ownerUser.name.split(' ').map((n) => n[0]).join('').toUpperCase()
          : 'UN';

        return {
          id: org.id,
          name: org.name,
          status,
          kycVerified: verified,
          gmv: 'KES 0.00',
          productsCount: 0,
          rating: 5.0,
          joined: new Date(org.createdAt).toLocaleDateString('en-US', {
            month: 'short',
            day: '2-digit',
            year: 'numeric',
          }),
          ownerName: ownerUser ? ownerUser.name : 'Unknown Owner',
          ownerInitials: initials.slice(0, 2),
          ownerEmail: ownerUser ? ownerUser.email : 'N/A',
          ownerPhone: ownerUser?.mpesaNumber || 'N/A',
          adminName: null,
          adminEmail: null,
          escrowBalance: 'KES 0.00',
          availablePayout: 'KES 0.00',
          nextPayout: isSuspended ? 'Suspended' : 'None',
          plan: 'Growth Tier (3% Fee)'
        };
      });

      return merchantsList;
    } catch (err: any) {
      throw new BadRequestException(`Failed to retrieve merchants: ${err.message}`);
    }
  }

  @Get('merchants/:id')
  async getMerchant(@Param('id') id: string) {
    const org = await prisma.organization.findUnique({
      where: { id },
      include: {
        members: {
          where: { role: 'owner' },
        },
      },
    });

    if (!org) {
      throw new NotFoundException('Merchant not found');
    }

    const ownerMember = org.members[0];
    const ownerUser = ownerMember 
      ? await prisma.user.findUnique({ where: { id: ownerMember.userId } })
      : null;

    let verified = false;
    let verificationState = 'unverified';
    if (org.metadata) {
      try {
        const meta = JSON.parse(org.metadata);
        verified = meta.verified === true || meta.verified === 'true';
        verificationState = meta.verificationState || (verified ? 'verified' : 'unverified');
      } catch {}
    }

    const isSuspended = org.isArchived;

    let status = 'Offline';
    if (isSuspended) {
      status = 'Suspended';
    } else if (verificationState === 'verified') {
      status = 'Active';
    }

    const initials = ownerUser 
      ? ownerUser.name.split(' ').map((n) => n[0]).join('').toUpperCase()
      : 'UN';

    return {
      id: org.id,
      name: org.name,
      status,
      kycVerified: verified,
      gmv: 'KES 0.00',
      productsCount: 0,
      rating: 5.0,
      joined: new Date(org.createdAt).toLocaleDateString('en-US', {
        month: 'short',
        day: '2-digit',
        year: 'numeric',
      }),
      ownerName: ownerUser ? ownerUser.name : 'Unknown Owner',
      ownerInitials: initials.slice(0, 2),
      ownerEmail: ownerUser ? ownerUser.email : 'N/A',
      ownerPhone: ownerUser?.mpesaNumber || 'N/A',
      adminName: null,
      adminEmail: null,
      escrowBalance: 'KES 0.00',
      availablePayout: 'KES 0.00',
      nextPayout: isSuspended ? 'Suspended' : 'None',
      plan: 'Growth Tier (3% Fee)'
    };
  }

  @Post('merchants/:id/action')
  async performMerchantAction(
    @Param('id') id: string,
    @Body() body: { action: 'suspend' | 'activate' | 'offline' }
  ) {
    const { action } = body;
    if (!action) {
      throw new BadRequestException('Action is required');
    }

    const org = await prisma.organization.findUnique({ where: { id } });
    if (!org) {
      throw new NotFoundException('Merchant organization not found');
    }

    const isSuspended = action === 'suspend';
    
    await prisma.organization.update({
      where: { id },
      data: {
        isArchived: isSuspended,
      },
    });

    const status = isSuspended ? 'Suspended' : action === 'activate' ? 'Active' : 'Offline';
    return { success: true, status };
  }
}
