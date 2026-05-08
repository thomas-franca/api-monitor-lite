import { Body, Controller, Get, Param, Patch, Post, Req, UseGuards } from '@nestjs/common';
import { RootAuthUser } from '../auth/types';
import { BlockClientDto } from './dto/block-client.dto';
import { CreateClientDto } from './dto/create-client.dto';
import { RootLoginDto } from './dto/root-login.dto';
import { UpdateTicketStatusDto } from './dto/update-ticket-status.dto';
import { RootAuthGuard } from './root-auth.guard';
import { RootService } from './root.service';

type RootRequest = { user: RootAuthUser };

@Controller('root')
export class RootController {
  constructor(private readonly rootService: RootService) {}

  @Post('auth/login')
  login(@Body() dto: RootLoginDto) {
    return this.rootService.login(dto);
  }

  @UseGuards(RootAuthGuard)
  @Get('clients')
  listClients() {
    return this.rootService.listClients();
  }

  @UseGuards(RootAuthGuard)
  @Post('clients')
  createClient(@Req() request: RootRequest, @Body() dto: CreateClientDto) {
    return this.rootService.createClient(request.user.id, dto);
  }

  @UseGuards(RootAuthGuard)
  @Patch('clients/:id/block')
  blockClient(
    @Req() request: RootRequest,
    @Param('id') id: string,
    @Body() dto: BlockClientDto,
  ) {
    return this.rootService.blockClient(request.user.id, id, dto);
  }

  @UseGuards(RootAuthGuard)
  @Patch('clients/:id/unblock')
  unblockClient(@Req() request: RootRequest, @Param('id') id: string) {
    return this.rootService.unblockClient(request.user.id, id);
  }

  @UseGuards(RootAuthGuard)
  @Get('support-tickets')
  listSupportTickets() {
    return this.rootService.listSupportTickets();
  }

  @UseGuards(RootAuthGuard)
  @Patch('support-tickets/:id')
  updateSupportTicket(@Param('id') id: string, @Body() dto: UpdateTicketStatusDto) {
    return this.rootService.updateSupportTicket(id, dto);
  }
}
