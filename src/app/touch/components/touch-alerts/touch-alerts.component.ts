import {ChangeDetectionStrategy, Component, inject} from '@angular/core';
import {AsyncPipe, DatePipe} from '@angular/common';
import {takeUntilDestroyed} from '@angular/core/rxjs-interop';
import {Router, RouterLink} from '@angular/router';
import {map, timer} from 'rxjs';
import {ServerStatusService} from '../../services/server-status.service';

const DISPLAY_MS = 60_000;

@Component({
  selector: 'app-touch-alerts',
  imports: [AsyncPipe, DatePipe, RouterLink],
  templateUrl: './touch-alerts.component.html',
  styleUrl: './touch-alerts.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class TouchAlertsComponent {

  private router = inject(Router);

  view$ = inject(ServerStatusService).alerts$.pipe(map(alerts => ({alerts})));

  constructor() {
    timer(DISPLAY_MS)
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.router.navigate(['/touch']));
  }
}
