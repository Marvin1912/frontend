import {
  ChangeDetectionStrategy, Component, DOCUMENT, Injector, afterNextRender, inject, signal
} from '@angular/core';
import {takeUntilDestroyed} from '@angular/core/rxjs-interop';
import {Router, RouterLink} from '@angular/router';
import {MatIconModule} from '@angular/material/icon';
import {fromEvent, startWith, switchMap, timer} from 'rxjs';
import {PortfolioService} from '../../services/portfolio.service';
import {PortfolioReport} from '../../models/portfolio.model';

const IDLE_MS = 5 * 60_000;
const MISSING = '–';

type ReportState =
  | {status: 'loading' | 'empty' | 'error'}
  | {status: 'ready'; report: PortfolioReport};

@Component({
  selector: 'app-touch-report',
  imports: [MatIconModule, RouterLink],
  templateUrl: './touch-report.component.html',
  styleUrl: './touch-report.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class TouchReportComponent {

  private portfolio = inject(PortfolioService);
  private router = inject(Router);
  private injector = inject(Injector);

  readonly state = signal<ReportState>({status: 'loading'});

  constructor() {
    this.portfolio.getLatestReport().pipe(takeUntilDestroyed()).subscribe({
      next: report => this.show(report),
      error: () => this.state.set({status: 'error'})
    });

    fromEvent(inject(DOCUMENT), 'pointerdown').pipe(
      startWith(null),
      switchMap(() => timer(IDLE_MS)),
      takeUntilDestroyed()
    ).subscribe(() => this.router.navigate(['/touch']));
  }

  month(report: PortfolioReport): string {
    return this.formatDate(report.period_start, {month: 'long', year: 'numeric'});
  }

  day(isoDate: string): string {
    return this.formatDate(isoDate, {day: 'numeric', month: 'short'});
  }

  eur(raw: string | null, signed = false): string {
    return this.formatNumber(raw, 2, 2, signed, ' €');
  }

  pct(raw: string | null): string {
    return this.formatNumber(raw, 2, 2, true, ' %');
  }

  quantity(raw: string): string {
    return this.formatNumber(raw, 0, 8, false, '');
  }

  trend(raw: string | null): 'up' | 'down' | null {
    const value = Number(raw);
    return value > 0 ? 'up' : value < 0 ? 'down' : null;
  }

  private show(report: PortfolioReport | null): void {
    if (!report) {
      this.state.set({status: 'empty'});
      return;
    }
    this.state.set({status: 'ready', report});
    if (!report.read) {
      // Read means seen: wait until the report is on the screen.
      afterNextRender(() => this.portfolio.markReportRead(report.year, report.month), {injector: this.injector});
    }
  }

  private formatNumber(raw: string | null, minDigits: number, maxDigits: number, signed: boolean, unit: string): string {
    const value = raw === null ? NaN : Number(raw);
    if (!Number.isFinite(value)) return MISSING;
    return value.toLocaleString('de-DE', {
      minimumFractionDigits: minDigits,
      maximumFractionDigits: maxDigits,
      signDisplay: signed ? 'exceptZero' : 'auto'
    }) + unit;
  }

  /** ISO dates are parsed as UTC, so they have to be formatted as UTC too. */
  private formatDate(isoDate: string, options: Intl.DateTimeFormatOptions): string {
    return new Date(isoDate).toLocaleDateString('de-DE', {...options, timeZone: 'UTC'});
  }
}
