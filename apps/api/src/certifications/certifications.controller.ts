import { Controller, Get, Post, Patch, Delete, Body, Param, Req, UseGuards } from '@nestjs/common';
import { SessionGuard } from '../auth/guards/session.guard';
import { CertificationsService } from './certifications.service';
import { CertificationStatus } from '@prisma/client';

@Controller('users/:userId/certifications')
@UseGuards(SessionGuard)
export class CertificationsController {
  constructor(private readonly certificationsService: CertificationsService) {}

  @Get()
  async getUserCertifications(@Param('userId') userId: string, @Req() req: any) {
    const currentUserId = req.user.userId;
    return this.certificationsService.getUserCertifications(currentUserId, userId);
  }

  @Post()
  async createCertification(
    @Param('userId') userId: string,
    @Body() data: { name: string; fileUrl?: string },
    @Req() req: any,
  ) {
    const currentUserId = req.user.userId;
    return this.certificationsService.createCertification(currentUserId, userId, data);
  }

  @Delete(':certId')
  async deleteCertification(
    @Param('certId') certId: string,
    @Req() req: any,
  ) {
    const currentUserId = req.user.userId;
    return this.certificationsService.deleteCertification(certId, currentUserId);
  }
}

@Controller('certifications/:certId')
@UseGuards(SessionGuard)
export class CertificationApprovalController {
  constructor(private readonly certificationsService: CertificationsService) {}

  @Patch()
  async updateCertification(
    @Param('certId') certId: string,
    @Body() data: { status: CertificationStatus },
    @Req() req: any,
  ) {
    const currentUserId = req.user.userId;
    return this.certificationsService.updateCertification(certId, currentUserId, data);
  }
}

@Controller('orgs/:orgId/certifications')
@UseGuards(SessionGuard)
export class OrgCertificationsController {
  constructor(private readonly certificationsService: CertificationsService) {}

  @Get('pending')
  async getOrgPendingCertifications(@Param('orgId') orgId: string, @Req() req: any) {
    const currentUserId = req.user.userId;
    return this.certificationsService.getOrgPendingCertifications(orgId, currentUserId);
  }
}
