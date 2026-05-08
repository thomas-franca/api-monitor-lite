import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { Roles } from '../auth/decorators/roles.decorator';
import { AuthUser } from '../auth/types';
import { ChecksService } from '../checks/checks.service';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ClientAccessGuard } from '../auth/guards/client-access.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { CreateMonitorDto } from './dto/create-monitor.dto';
import { UpdateMonitorDto } from './dto/update-monitor.dto';
import { MonitorsService } from './monitors.service';

@UseGuards(JwtAuthGuard, ClientAccessGuard, RolesGuard)
@Controller('monitors')
export class MonitorsController {
  constructor(
    private readonly monitorsService: MonitorsService,
    private readonly checksService: ChecksService,
  ) {}

  @Get()
  list(@CurrentUser() user: AuthUser) {
    return this.monitorsService.list(user.clientAccountId);
  }

  @Post()
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateMonitorDto) {
    return this.monitorsService.create(user, dto);
  }

  @Get(':id')
  findOne(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.monitorsService.findOne(user.clientAccountId, id);
  }

  @Patch(':id')
  update(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() dto: UpdateMonitorDto,
  ) {
    return this.monitorsService.update(user, id, dto);
  }

  @Roles(UserRole.OWNER, UserRole.ADMINISTRATOR)
  @Delete(':id')
  delete(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.monitorsService.delete(user.clientAccountId, id);
  }

  @Post(':id/run-check')
  runCheck(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.checksService.runManualCheck(user.clientAccountId, id);
  }

  @Get(':id/checks')
  listChecks(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.checksService.listForMonitor(user.clientAccountId, id);
  }
}
