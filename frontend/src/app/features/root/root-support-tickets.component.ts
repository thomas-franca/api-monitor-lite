import { AsyncPipe, DatePipe, NgClass } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BehaviorSubject, switchMap } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatTableModule } from '@angular/material/table';
import { SupportTicket, SupportTicketStatus } from '../../core/services/api.types';
import { RootService } from '../../core/services/root.service';

@Component({
  selector: 'app-root-support-tickets',
  standalone: true,
  imports: [AsyncPipe, DatePipe, NgClass, RouterLink, MatButtonModule, MatCardModule, MatTableModule],
  templateUrl: './root-support-tickets.component.html',
})
export class RootSupportTicketsComponent implements OnInit {
  private readonly refreshSubject = new BehaviorSubject<void>(undefined);
  tickets$ = this.refreshSubject.pipe(switchMap(() => this.rootService.listSupportTickets()));
  readonly columns = ['client', 'ticket', 'openedBy', 'status', 'createdAt', 'actions'];

  constructor(private readonly rootService: RootService) {}

  ngOnInit() {
    this.refresh();
  }

  setStatus(ticket: SupportTicket, status: SupportTicketStatus) {
    this.rootService.updateSupportTicket(ticket.id, status).subscribe(() => this.refresh());
  }

  statusClass(status: SupportTicketStatus) {
    return {
      warning: status === 'OPEN',
      info: status === 'IN_PROGRESS',
      success: status === 'RESOLVED',
    };
  }

  private refresh() {
    this.refreshSubject.next();
  }
}
