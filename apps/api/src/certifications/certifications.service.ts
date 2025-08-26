import { Injectable, ForbiddenException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CertificationStatus } from '@prisma/client';

@Injectable()
export class CertificationsService {
  constructor(private readonly prisma: PrismaService) {}

  async getUserCertifications(userId: string, targetUserId: string) {
    // Users can only view their own certifications or certifications of users in the same orgs
    if (userId !== targetUserId) {
      // Check if they're in the same orgs
      const userOrgs = await this.prisma.membership.findMany({
        where: { userId },
        select: { orgId: true },
      });

      const targetUserOrgs = await this.prisma.membership.findMany({
        where: { userId: targetUserId },
        select: { orgId: true },
      });

      const userOrgIds = userOrgs.map(m => m.orgId);
      const targetUserOrgIds = targetUserOrgs.map(m => m.orgId);
      const commonOrgs = userOrgIds.filter(id => targetUserOrgIds.includes(id));

      if (commonOrgs.length === 0) {
        throw new ForbiddenException('Cannot view certifications of users in different organizations');
      }
    }

    return this.prisma.certification.findMany({
      where: { userId: targetUserId },
      include: {
        approver: {
          select: { id: true, email: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createCertification(userId: string, targetUserId: string, data: { name: string; fileUrl?: string }) {
    // Users can only create their own certifications
    if (userId !== targetUserId) {
      throw new ForbiddenException('Can only create your own certifications');
    }

    return this.prisma.certification.create({
      data: {
        ...data,
        userId,
        status: 'PENDING',
      },
      include: {
        approver: {
          select: { id: true, email: true },
        },
      },
    });
  }

  async updateCertification(certId: string, userId: string, data: { status: CertificationStatus }) {
    // Check if certification exists
    const certification = await this.prisma.certification.findUnique({
      where: { id: certId },
      include: {
        user: {
          include: {
            memberships: {
              where: { userId },
              include: {
                org: true,
              },
            },
          },
        },
      },
    });

    if (!certification) {
      throw new NotFoundException('Certification not found');
    }

    // Check if user is ADMIN or OWNER of the org that the certification user belongs to
    const userMembership = certification.user.memberships.find(m => m.orgId);
    if (!userMembership || (userMembership.role !== 'ADMIN' && userMembership.role !== 'OWNER')) {
      throw new ForbiddenException('Insufficient permissions to approve/reject certifications');
    }

    const updateData: any = { status: data.status };
    if (data.status === 'APPROVED' || data.status === 'REJECTED') {
      updateData.approvedBy = userId;
      updateData.approvedAt = new Date();
    }

    return this.prisma.certification.update({
      where: { id: certId },
      data: updateData,
      include: {
        approver: {
          select: { id: true, email: true },
        },
      },
    });
  }

  async deleteCertification(certId: string, userId: string) {
    // Check if certification exists
    const certification = await this.prisma.certification.findUnique({
      where: { id: certId },
    });

    if (!certification) {
      throw new NotFoundException('Certification not found');
    }

    // Users can only delete their own certifications
    if (certification.userId !== userId) {
      throw new ForbiddenException('Can only delete your own certifications');
    }

    return this.prisma.certification.delete({
      where: { id: certId },
    });
  }

  async getOrgPendingCertifications(orgId: string, userId: string) {
    // Check if user is ADMIN or OWNER of the org
    const membership = await this.prisma.membership.findUnique({
      where: { userId_orgId: { userId, orgId } },
    });

    if (!membership || (membership.role !== 'ADMIN' && membership.role !== 'OWNER')) {
      throw new ForbiddenException('Insufficient permissions to view pending certifications');
    }

    // Get all members of the org
    const orgMembers = await this.prisma.membership.findMany({
      where: { orgId },
      select: { userId: true },
    });

    const memberIds = orgMembers.map(m => m.userId);

    return this.prisma.certification.findMany({
      where: {
        userId: { in: memberIds },
        status: 'PENDING',
      },
      include: {
        user: {
          select: { id: true, email: true },
        },
        approver: {
          select: { id: true, email: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }
}
