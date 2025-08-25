import { CanActivate, ExecutionContext, Injectable, ForbiddenException, SetMetadata } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Role } from '@prisma/client';

export const ROLES_KEY = 'roles';
export const Roles = (...roles: ('OWNER'|'ADMIN'|'MEMBER')[]) => SetMetadata(ROLES_KEY, roles);

export type OrgAction = 'invite' | 'list_members' | 'change_role' | 'remove_member';

export function canAct(actorRole: Role, action: OrgAction, targetRole?: Role): boolean {
  if (actorRole === 'OWNER') return true;
  if (actorRole === 'ADMIN') {
    switch (action) {
      case 'invite':
        return targetRole !== 'OWNER';
      case 'list_members':
        return true;
      case 'change_role':
        return targetRole !== 'OWNER';
      case 'remove_member':
        return targetRole !== 'OWNER';
    }
  }
  return false;
}

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const required = this.reflector.getAllAndOverride<string[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!required || required.length === 0) return true;
    const request = context.switchToHttp().getRequest();
    const membership = request.membership as { role: Role } | undefined;
    if (!membership) throw new ForbiddenException('Missing tenant membership');
    const allowed = required.includes(membership.role);
    if (!allowed) throw new ForbiddenException('Insufficient role');
    return true;
  }
}


