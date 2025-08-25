import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common'
import { PrismaService } from '../../prisma/prisma.service'
import type { Request } from 'express'

@Injectable()
export class TenantMembershipGuard implements CanActivate {
  constructor(private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<Request & { user?: any; membership?: any }>()
    const userId = (req as any).user?.userId as string | undefined
    const orgId = (req.params as any)?.orgId as string | undefined
    if (!userId || !orgId) throw new ForbiddenException('Forbidden')
    const membership = await this.prisma.membership.findUnique({ where: { userId_orgId: { userId, orgId } } })
    if (!membership) throw new ForbiddenException('Not a member of this organization')
    ;(req as any).membership = membership
    return true
  }
}


