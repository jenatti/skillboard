import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common'
import { PrismaService } from '../prisma/prisma.service'
import { JwtService } from '@nestjs/jwt'
import { env, isSuperuser } from '@sf/config'
import type { Role } from '@prisma/client'
import { canAct } from '../auth/guards/roles.guard'

@Injectable()
export class OrgsService {
  constructor(private readonly prisma: PrismaService, private readonly jwt: JwtService) {}

  async getOrg(orgId: string) {
    const org = await this.prisma.organization.findUnique({ where: { id: orgId } })
    if (!org) throw new NotFoundException('Organization not found')
    return org
  }

  async listOrgs(user: { platformRole?: string | null; id: string }) {
    // Superusers can see all organizations
    if (isSuperuser(user)) {
      return await this.prisma.organization.findMany({
        select: {
          id: true,
          name: true,
          createdAt: true,
          _count: {
            select: {
              memberships: true
            }
          }
        },
        orderBy: { createdAt: 'desc' }
      })
    }

    // Regular users can only see organizations they're members of
    const memberships = await this.prisma.membership.findMany({
      where: { userId: user.id },
      include: {
        org: {
          select: {
            id: true,
            name: true,
            createdAt: true,
            _count: {
              select: {
                memberships: true
              }
            }
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    })

    return memberships.map(m => ({
      ...m.org,
      userRole: m.role
    }))
  }

  // Invites
  async createOrResendInvite(actorRole: Role, orgId: string, email: string, role: Role) {
    if (!canAct(actorRole, 'invite', role)) throw new ForbiddenException('Not allowed')
    await this.getOrg(orgId)
    const token = this.jwt.sign({ orgId, email, role, type: 'invite' }, { secret: env.INVITE_TOKEN_SECRET, expiresIn: env.INVITE_TOKEN_TTL_SEC })
    const existing = await this.prisma.invite.findFirst({ where: { orgId, email, usedAt: null } })
    if (existing) {
      await this.prisma.invite.update({ where: { id: existing.id }, data: { token } })
      return { id: existing.id, token }
    }
    const created = await this.prisma.invite.create({ data: { orgId, email, role, token } })
    return { id: created.id, token }
  }

  async getInviteByToken(token: string) {
    let payload: any
    try {
      payload = this.jwt.verify(token, { secret: env.INVITE_TOKEN_SECRET })
    } catch {
      throw new BadRequestException('Invalid or expired token')
    }
    const invite = await this.prisma.invite.findUnique({ where: { token }, include: { org: true } })
    if (!invite || invite.usedAt) throw new BadRequestException('Invalid or expired token')
    return { orgName: invite.org.name, role: invite.role, orgId: invite.orgId }
  }

  async acceptInvite(userId: string, token: string) {
    let decoded: any
    try {
      decoded = this.jwt.verify(token, { secret: env.INVITE_TOKEN_SECRET })
    } catch {
      throw new BadRequestException('Invalid or expired token')
    }
    const invite = await this.prisma.invite.findUnique({ where: { token } })
    if (!invite || invite.usedAt) throw new BadRequestException('Invalid or expired token')

    // idempotent: ensure membership exists
    await this.prisma.$transaction(async (tx) => {
      const existing = await tx.membership.findUnique({ where: { userId_orgId: { userId, orgId: invite.orgId } } })
      if (!existing) {
        await tx.membership.create({ data: { userId, orgId: invite.orgId, role: invite.role } })
      }
      await tx.invite.update({ where: { id: invite.id }, data: { usedAt: new Date() } })
    })
    return { ok: true, orgId: invite.orgId }
  }

  // Members
  async listMembers(actorRole: Role, orgId: string) {
    if (!canAct(actorRole, 'list_members')) throw new ForbiddenException('Not allowed')
    const members = await this.prisma.membership.findMany({ where: { orgId }, include: { user: true }, orderBy: { createdAt: 'asc' } })
    return members.map(m => ({ userId: m.userId, email: m.user.email, role: m.role, joinedAt: m.createdAt }))
  }

  async changeRole(actorRole: Role, orgId: string, targetUserId: string, newRole: Role) {
    const target = await this.prisma.membership.findUnique({ where: { userId_orgId: { userId: targetUserId, orgId } } })
    if (!target) throw new NotFoundException('Member not found')
    if (newRole === 'OWNER' && actorRole !== 'OWNER') throw new ForbiddenException('Only owner can set owner')
    if (!canAct(actorRole, 'change_role', target.role)) throw new ForbiddenException('Not allowed')
    await this.prisma.membership.update({ where: { id: target.id }, data: { role: newRole } })
    return { ok: true }
  }

  async removeMember(actorRole: Role, orgId: string, targetUserId: string) {
    const target = await this.prisma.membership.findUnique({ where: { userId_orgId: { userId: targetUserId, orgId } } })
    if (!target) return { ok: true }
    if (!canAct(actorRole, 'remove_member', target.role)) throw new ForbiddenException('Not allowed')
    if (target.role === 'OWNER') {
      const ownerCount = await this.prisma.membership.count({ where: { orgId, role: 'OWNER' } })
      if (ownerCount <= 1) throw new BadRequestException('Cannot remove last owner')
    }
    await this.prisma.membership.delete({ where: { id: target.id } })
    return { ok: true }
  }
}


