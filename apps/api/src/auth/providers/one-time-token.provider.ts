import { Injectable } from '@nestjs/common'
import { JwtService } from '@nestjs/jwt'
import { env } from '@sf/config'

type TokenType = 'reset' | 'verify'

@Injectable()
export class OneTimeTokenProvider {
  constructor(private readonly jwt: JwtService) {}

  sign(userId: string, type: TokenType): string {
    const secret = type === 'reset' ? env.RESET_TOKEN_SECRET : env.VERIFY_TOKEN_SECRET
    const expiresIn = type === 'reset' ? env.RESET_TOKEN_TTL_SEC : env.VERIFY_TOKEN_TTL_SEC
    return this.jwt.sign({ sub: userId, type }, { secret, expiresIn })
  }

  verify(token: string, type: TokenType): { sub: string } {
    const secret = type === 'reset' ? env.RESET_TOKEN_SECRET : env.VERIFY_TOKEN_SECRET
    const decoded = this.jwt.verify<{ sub: string; type: TokenType }>(token, { secret })
    if (decoded.type !== type) throw new Error('Invalid token type')
    return { sub: decoded.sub }
  }
}


