import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

@Injectable()
export class RootAuthGuard extends AuthGuard('root-jwt') {}
