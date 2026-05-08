import { Body, Controller, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { Roles } from '../auth/decorators/roles.decorator';
import { ClientAccessGuard } from '../auth/guards/client-access.guard';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { AuthUser } from '../auth/types';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { AccountService } from './account.service';
import { CreateAccountUserDto } from './dto/create-account-user.dto';
import { CreateSupportTicketDto } from './dto/create-support-ticket.dto';
import { UpdateUserRoleDto } from './dto/update-user-role.dto';

@Controller()
export class AccountController {
  constructor(private readonly accountService: AccountService) {}

  @UseGuards(JwtAuthGuard)
  @Get('account')
  getAccount(@CurrentUser() user: AuthUser) {
    return this.accountService.getAccount(user);
  }

  @UseGuards(JwtAuthGuard, ClientAccessGuard, RolesGuard)
  @Roles(UserRole.OWNER, UserRole.ADMINISTRATOR)
  @Get('account/users')
  listUsers(@CurrentUser() user: AuthUser) {
    return this.accountService.listUsers(user);
  }

  @UseGuards(JwtAuthGuard, ClientAccessGuard, RolesGuard)
  @Roles(UserRole.OWNER, UserRole.ADMINISTRATOR)
  @Post('account/users')
  createUser(@CurrentUser() user: AuthUser, @Body() dto: CreateAccountUserDto) {
    return this.accountService.createUser(user, dto);
  }

  @UseGuards(JwtAuthGuard, ClientAccessGuard, RolesGuard)
  @Roles(UserRole.OWNER, UserRole.ADMINISTRATOR)
  @Patch('account/users/:id/role')
  updateUserRole(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() dto: UpdateUserRoleDto,
  ) {
    return this.accountService.updateUserRole(user, id, dto);
  }

  @UseGuards(JwtAuthGuard, ClientAccessGuard, RolesGuard)
  @Roles(UserRole.OWNER, UserRole.ADMINISTRATOR)
  @Patch('account/users/:id/disable')
  disableUser(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.accountService.disableUser(user, id);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.OWNER, UserRole.ADMINISTRATOR)
  @Post('support-tickets')
  createSupportTicket(
    @CurrentUser() user: AuthUser,
    @Body() dto: CreateSupportTicketDto,
  ) {
    return this.accountService.createSupportTicket(user, dto);
  }
}
