import { AsyncPipe, DatePipe } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Observable } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { DashboardSummary } from '../../core/services/api.types';
import { MonitorService } from '../../core/services/monitor.service';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    AsyncPipe,
    DatePipe,
    RouterLink,
    MatButtonModule,
    MatCardModule,
    MatIconModule,
    MatTableModule,
  ],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss',
})
export class DashboardComponent implements OnInit {
  summary$!: Observable<DashboardSummary>;
  readonly monitorColumns = ['name', 'status', 'latency', 'checkedAt'];

  constructor(private readonly monitorService: MonitorService) {}

  ngOnInit() {
    this.summary$ = this.monitorService.dashboard();
  }
}
