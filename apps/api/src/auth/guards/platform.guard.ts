import { CanActivate, ExecutionContext, Injectable, UnauthorizedException, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PLATFORM_KEY, PlatformRequirement } from '../decorators/platform.decorator';

@Injectable()
export class PlatformGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(ctx: ExecutionContext): boolean {
    const required = this.reflector.get<PlatformRequirement>(PLATFORM_KEY, ctx.getHandler())
      || this.reflector.get<PlatformRequirement>(PLATFORM_KEY, ctx.getClass());

    if (!required) return true;

    const req = ctx.switchToHttp().getRequest();
    const user = req.user;

    if (!user) throw new UnauthorizedException();

    if (required === 'SUPERUSER' && user.platformRole === 'SUPERUSER') return true;

    throw new ForbiddenException();
  }
}
