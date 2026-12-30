import {ChangeDetectionStrategy, Component, inject} from '@angular/core';
import {AsyncPipe} from '@angular/common';
import {RouterLink} from '@angular/router';
import {map, startWith} from 'rxjs';
import {ServerAlert} from '../../models/server-status.model';
import {ServerStatusService} from '../../services/server-status.service';

const CPU_WARN_PCT = 70;
const CPU_BAD_PCT = 90;

interface StatusView {
  level: 'ok' | 'warn' | 'bad' | 'unknown';
  label: string;
  percent?: number;
}

const LOADING: StatusView = {level: 'unknown', label: '…'};

@Component({
  selector: 'app-server-status-bar',
  imports: [AsyncPipe, RouterLink],
  templateUrl: './server-status-bar.component.html',
  styleUrl: './server-status-bar.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ServerStatusBarComponent {

  private status = inject(ServerStatusService);

  cpu$ = this.status.cpuPercent$.pipe(map(value => this.toCpuView(value)), startWith(LOADING));
  alerts$ = this.status.alerts$.pipe(map(alerts => this.toAlertsView(alerts)), startWith(LOADING));

  private toCpuView(value: number | null): StatusView {
    if (value === null) return {level: 'unknown', label: 'nicht verfügbar'};
    // The level follows the rounded value, so the colour always matches the number shown
    const percent = Math.round(value);
    const level = percent >= CPU_BAD_PCT ? 'bad' : percent >= CPU_WARN_PCT ? 'warn' : 'ok';
    return {level, label: `${percent} %`, percent};
  }

  private toAlertsView(alerts: ServerAlert[] | null): StatusView {
    if (!alerts) return {level: 'unknown', label: 'Alerts nicht verfügbar'};
    if (!alerts.length) return {level: 'ok', label: 'Keine Alerts'};
    return {
      level: alerts.some(alert => alert.level === 'high') ? 'bad' : 'warn',
      label: alerts.length === 1 ? '1 Alert' : `${alerts.length} Alerts`
    };
  }
}
