import { Controller, Get, Post, Delete, Query, Body, Param, BadRequestException, UseGuards, InternalServerErrorException } from '@nestjs/common';
import { AuthGuard } from '../../guards/auth.guard';
import { prisma } from '../../auth';

@Controller('api/statements')
@UseGuards(AuthGuard)
export class StatementsController {

  @Get()
  async getStatements(@Query('orgId') orgId: string) {
    if (!orgId) {
      throw new BadRequestException('Organization ID is required');
    }
    return await prisma.statement.findMany({
      where: { orgId }
    });
  }

  @Post()
  async createStatement(@Body() body: any) {
    const { 
      orgId, name, period, status, gross, fees, platform, marketing, 
      tax, net, year, taxType, kraPin, ordersCount, startDate, endDate 
    } = body;

    if (!orgId || !name || !period) {
      throw new BadRequestException('Organization ID, Name and Period are required fields');
    }

    // Overlap and hierarchy logic if dates are provided
    if (startDate && endDate) {
      const newStart = new Date(startDate);
      const newEnd = new Date(endDate);

      const existingStatements = await prisma.statement.findMany({
        where: { orgId, startDate: { not: null }, endDate: { not: null } }
      });

      let largerExists = false;
      const idsToDelete: string[] = [];

      for (const s of existingStatements) {
        const estStart = new Date(s.startDate!);
        const estEnd = new Date(s.endDate!);
        const overlaps = (newStart <= estEnd) && (newEnd >= estStart);

        if (overlaps) {
          const newDuration = newEnd.getTime() - newStart.getTime();
          const estDuration = estEnd.getTime() - estStart.getTime();
          if (estDuration > newDuration) {
            largerExists = true;
          } else {
            idsToDelete.push(s.id);
          }
        }
      }

      if (largerExists) {
        throw new BadRequestException('An existing statement covers a larger date range within this period and takes precedence.');
      }

      if (idsToDelete.length > 0) {
        await prisma.statement.deleteMany({
          where: { id: { in: idsToDelete } }
        });
      }
    }

    const id = `stmt_${Date.now()}`;
    const fileExt = taxType === 'Kenya Withholding Return' ? 'csv' : 'pdf';
    const baseUrl = process.env.NEXT_PUBLIC_R2_PUBLIC_URL || process.env.R2_ENDPOINT;
    if (!baseUrl) {
      throw new InternalServerErrorException('Storage configuration is missing. Cannot generate statement.');
    }
    const downloadUrl = `${baseUrl}/exports/${orgId}_${id}.${fileExt}`;

    return await prisma.statement.create({
      data: {
        id,
        orgId,
        name,
        period,
        status: status || 'closed',
        gross: Number(gross) || 0,
        fees: Number(fees) || 0,
        platform: Number(platform) || 0,
        marketing: Number(marketing) || 0,
        tax: Number(tax) || 0,
        net: Number(net) || 0,
        generatedDate: `Generated ${new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`,
        year: Number(year) || new Date().getFullYear(),
        downloadUrl,
        taxType,
        kraPin,
        ordersCount: Number(ordersCount) || 0,
        startDate,
        endDate
      }
    });
  }

  @Delete(':id')
  async deleteStatement(@Param('id') id: string) {
    try {
      await prisma.statement.delete({ where: { id } });
      return { success: true, message: 'Statement deleted' };
    } catch {
      throw new BadRequestException('Statement not found');
    }
  }
}
