import { Controller, Get, UseGuards } from '@nestjs/common';
import { AuthUser } from '../auth/types';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { ClientAccessGuard } from '../auth/guards/client-access.guard';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AlertsService } from './alerts.service';

@UseGuards(JwtAuthGuard, ClientAccessGuard)
@Controller('alerts')
export class AlertsController {
  constructor(private readonly alertsService: AlertsService) {}

  @Get()
  list(@CurrentUser() user: AuthUser) {
    return this.alertsService.list(user.clientAccountId);
  }
}
