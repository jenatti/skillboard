import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common'
import { AuthService } from '../auth.service'

@Injectable()
export class SessionGuard implements CanActivate {
  constructor(private readonly auth: AuthService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const ctx = context.switchToHttp()
    const req = ctx.getRequest<any>()
    const res = ctx.getResponse<any>()
    const userId = await this.auth.resolveUserIdFromRequest(req, res)
    if (!userId) throw new UnauthorizedException('Unauthorized')
    req.user = { userId }
    return true
  }
}


