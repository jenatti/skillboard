import { Injectable, ForbiddenException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Role, SkillLevel } from '@prisma/client';

@Injectable()
export class SkillsService {
  constructor(private readonly prisma: PrismaService) {}

  async listOrgSkills(orgId: string, userId: string) {
    // Check if user is member of the org
    const membership = await this.prisma.membership.findUnique({
      where: { userId_orgId: { userId, orgId } },
    });

    if (!membership) {
      throw new ForbiddenException('Not a member of this organization');
    }

    return this.prisma.skill.findMany({
      where: { orgId },
      orderBy: { name: 'asc' },
    });
  }

  async createSkill(orgId: string, userId: string, data: { name: string; description?: string }) {
    // Check if user is ADMIN or OWNER of the org
    const membership = await this.prisma.membership.findUnique({
      where: { userId_orgId: { userId, orgId } },
    });

    if (!membership || (membership.role !== 'ADMIN' && membership.role !== 'OWNER')) {
      throw new ForbiddenException('Insufficient permissions to create skills');
    }

    return this.prisma.skill.create({
      data: {
        ...data,
        orgId,
      },
    });
  }

  async updateSkill(orgId: string, skillId: string, userId: string, data: { name?: string; description?: string }) {
    // Check if user is ADMIN or OWNER of the org
    const membership = await this.prisma.membership.findUnique({
      where: { userId_orgId: { userId, orgId } },
    });

    if (!membership || (membership.role !== 'ADMIN' && membership.role !== 'OWNER')) {
      throw new ForbiddenException('Insufficient permissions to update skills');
    }

    // Check if skill exists and belongs to the org
    const skill = await this.prisma.skill.findFirst({
      where: { id: skillId, orgId },
    });

    if (!skill) {
      throw new NotFoundException('Skill not found');
    }

    return this.prisma.skill.update({
      where: { id: skillId },
      data,
    });
  }

  async deleteSkill(orgId: string, skillId: string, userId: string) {
    // Check if user is ADMIN or OWNER of the org
    const membership = await this.prisma.membership.findUnique({
      where: { userId_orgId: { userId, orgId } },
    });

    if (!membership || (membership.role !== 'ADMIN' && membership.role !== 'OWNER')) {
      throw new ForbiddenException('Insufficient permissions to delete skills');
    }

    // Check if skill exists and belongs to the org
    const skill = await this.prisma.skill.findFirst({
      where: { id: skillId, orgId },
    });

    if (!skill) {
      throw new NotFoundException('Skill not found');
    }

    // Delete associated user skills first
    await this.prisma.userSkill.deleteMany({
      where: { skillId },
    });

    return this.prisma.skill.delete({
      where: { id: skillId },
    });
  }

  async getUserSkills(userId: string, targetUserId: string) {
    // Users can only view their own skills or skills of users in the same orgs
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
        throw new ForbiddenException('Cannot view skills of users in different organizations');
      }
    }

    return this.prisma.userSkill.findMany({
      where: { userId: targetUserId },
      include: {
        skill: true,
      },
      orderBy: { skill: { name: 'asc' } },
    });
  }

  async updateUserSkill(userId: string, targetUserId: string, skillId: string, level: SkillLevel) {
    // Users can only update their own skills
    if (userId !== targetUserId) {
      throw new ForbiddenException('Can only update your own skills');
    }

    // Check if skill exists
    const skill = await this.prisma.skill.findUnique({
      where: { id: skillId },
    });

    if (!skill) {
      throw new NotFoundException('Skill not found');
    }

    // Check if user is member of the org that owns the skill
    const membership = await this.prisma.membership.findUnique({
      where: { userId_orgId: { userId, orgId: skill.orgId } },
    });

    if (!membership) {
      throw new ForbiddenException('Not a member of the organization that owns this skill');
    }

    return this.prisma.userSkill.upsert({
      where: { userId_skillId: { userId, skillId } },
      create: { userId, skillId, level },
      update: { level },
      include: {
        skill: true,
      },
    });
  }

  async deleteUserSkill(userId: string, targetUserId: string, skillId: string) {
    // Users can only delete their own skills
    if (userId !== targetUserId) {
      throw new ForbiddenException('Can only delete your own skills');
    }

    return this.prisma.userSkill.delete({
      where: { userId_skillId: { userId, skillId } },
      include: {
        skill: true,
      },
    });
  }
}
