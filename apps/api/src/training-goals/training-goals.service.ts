import { Injectable, ForbiddenException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { GoalStatus } from '@prisma/client';

@Injectable()
export class TrainingGoalsService {
  constructor(private readonly prisma: PrismaService) {}

  async listOrgGoals(orgId: string, userId: string) {
    // Check if user is member of the org
    const membership = await this.prisma.membership.findUnique({
      where: { userId_orgId: { userId, orgId } },
    });

    if (!membership) {
      throw new ForbiddenException('Not a member of this organization');
    }

    return this.prisma.trainingGoal.findMany({
      where: { orgId },
      include: {
        creator: {
          select: { id: true, email: true },
        },
        _count: {
          select: { userGoals: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createGoal(orgId: string, userId: string, data: { title: string; description?: string; dueDate?: Date }) {
    // Check if user is ADMIN or OWNER of the org
    const membership = await this.prisma.membership.findUnique({
      where: { userId_orgId: { userId, orgId } },
    });

    if (!membership || (membership.role !== 'ADMIN' && membership.role !== 'OWNER')) {
      throw new ForbiddenException('Insufficient permissions to create training goals');
    }

    return this.prisma.trainingGoal.create({
      data: {
        ...data,
        orgId,
        createdBy: userId,
      },
      include: {
        creator: {
          select: { id: true, email: true },
        },
      },
    });
  }

  async updateGoal(orgId: string, goalId: string, userId: string, data: { title?: string; description?: string; dueDate?: Date }) {
    // Check if user is ADMIN or OWNER of the org
    const membership = await this.prisma.membership.findUnique({
      where: { userId_orgId: { userId, orgId } },
    });

    if (!membership || (membership.role !== 'ADMIN' && membership.role !== 'OWNER')) {
      throw new ForbiddenException('Insufficient permissions to update training goals');
    }

    // Check if goal exists and belongs to the org
    const goal = await this.prisma.trainingGoal.findFirst({
      where: { id: goalId, orgId },
    });

    if (!goal) {
      throw new NotFoundException('Training goal not found');
    }

    return this.prisma.trainingGoal.update({
      where: { id: goalId },
      data,
      include: {
        creator: {
          select: { id: true, email: true },
        },
      },
    });
  }

  async deleteGoal(orgId: string, goalId: string, userId: string) {
    // Check if user is ADMIN or OWNER of the org
    const membership = await this.prisma.membership.findUnique({
      where: { userId_orgId: { userId, orgId } },
    });

    if (!membership || (membership.role !== 'ADMIN' && membership.role !== 'OWNER')) {
      throw new ForbiddenException('Insufficient permissions to delete training goals');
    }

    // Check if goal exists and belongs to the org
    const goal = await this.prisma.trainingGoal.findFirst({
      where: { id: goalId, orgId },
    });

    if (!goal) {
      throw new NotFoundException('Training goal not found');
    }

    // Delete associated user goals first
    await this.prisma.userGoal.deleteMany({
      where: { goalId },
    });

    return this.prisma.trainingGoal.delete({
      where: { id: goalId },
    });
  }

  async getUserGoals(userId: string, targetUserId: string) {
    // Users can only view their own goals or goals of users in the same orgs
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
        throw new ForbiddenException('Cannot view goals of users in different organizations');
      }
    }

    return this.prisma.userGoal.findMany({
      where: { userId: targetUserId },
      include: {
        goal: {
          include: {
            creator: {
              select: { id: true, email: true },
            },
          },
        },
      },
      orderBy: { goal: { createdAt: 'desc' } },
    });
  }

  async updateUserGoal(userId: string, targetUserId: string, goalId: string, status: GoalStatus) {
    // Users can only update their own goals
    if (userId !== targetUserId) {
      throw new ForbiddenException('Can only update your own goals');
    }

    // Check if goal exists
    const goal = await this.prisma.trainingGoal.findUnique({
      where: { id: goalId },
    });

    if (!goal) {
      throw new NotFoundException('Training goal not found');
    }

    // Check if user is member of the org that owns the goal
    const membership = await this.prisma.membership.findUnique({
      where: { userId_orgId: { userId, orgId: goal.orgId } },
    });

    if (!membership) {
      throw new ForbiddenException('Not a member of the organization that owns this goal');
    }

    const updateData: any = { status };
    if (status === 'COMPLETE') {
      updateData.completedAt = new Date();
    } else {
      updateData.completedAt = null;
    }

    return this.prisma.userGoal.upsert({
      where: { userId_goalId: { userId, goalId } },
      create: { userId, goalId, ...updateData },
      update: updateData,
      include: {
        goal: {
          include: {
            creator: {
              select: { id: true, email: true },
            },
          },
        },
      },
    });
  }
}
