import { AsyncPipe, DatePipe } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { Observable } from 'rxjs';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { AlertEvent } from '../../core/services/api.types';
import { MonitorService } from '../../core/services/monitor.service';

@Component({
  selector: 'app-alerts',
  standalone: true,
  imports: [AsyncPipe, DatePipe, RouterLink, MatCardModule, MatIconModule],
  templateUrl: './alerts.component.html',
  styleUrl: './alerts.component.scss',
})
export class AlertsComponent implements OnInit {
  alerts$!: Observable<AlertEvent[]>;

  constructor(private readonly monitorService: MonitorService) {}

  ngOnInit() {
    this.alerts$ = this.monitorService.listAlerts();
  }
}
