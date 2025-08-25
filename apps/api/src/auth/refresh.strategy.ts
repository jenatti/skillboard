import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy } from 'passport-local';

@Injectable()
export class RefreshStrategy extends PassportStrategy(Strategy, 'refresh') {
  constructor() {
    super({ usernameField: 'refreshToken', passwordField: 'refreshToken' });
  }

  async validate(refreshToken: string) {
    if (!refreshToken) throw new UnauthorizedException();
    return { refreshToken };
  }
}


