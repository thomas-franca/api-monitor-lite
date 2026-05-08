import { Controller, Get, UseGuards } from '@nestjs/common';
import { AuthUser } from '../auth/types';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { ClientAccessGuard } from '../auth/guards/client-access.guard';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { DashboardService } from './dashboard.service';

@UseGuards(JwtAuthGuard, ClientAccessGuard)
@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get('summary')
  summary(@CurrentUser() user: AuthUser) {
    return this.dashboardService.summary(user.clientAccountId);
  }
}
