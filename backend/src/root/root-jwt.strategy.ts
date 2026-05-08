import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { RootAuthUser, RootJwtPayload } from '../auth/types';

@Injectable()
export class RootJwtStrategy extends PassportStrategy(Strategy, 'root-jwt') {
  constructor(config: ConfigService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.get<string>('JWT_SECRET') ?? 'development-secret',
    });
  }

  validate(payload: RootJwtPayload): RootAuthUser {
    if (payload.type !== 'root') {
      throw new UnauthorizedException('Invalid root token');
    }

    return {
      id: payload.sub,
      email: payload.email,
      type: 'root',
    };
  }
}
