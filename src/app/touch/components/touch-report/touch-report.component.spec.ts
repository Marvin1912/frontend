import {ComponentFixture, TestBed} from '@angular/core/testing';
import {Router, provideRouter} from '@angular/router';
import {NEVER, Observable, of, throwError} from 'rxjs';
import {PortfolioReport} from '../../models/portfolio.model';
import {PortfolioService} from '../../services/portfolio.service';
import {TouchReportComponent} from './touch-report.component';

const IDLE_MS = 5 * 60_000;

const REPORT: PortfolioReport = {
  year: 2026, month: 11, period_start: '2026-11-01', period_end: '2026-11-30',
  total_value_start: '1000.000000', total_value_end: '1025.000000',
  total_delta_eur: '25.000000', total_delta_pct: '2.50', read: false,
  lines: [
    {ticker: 'DEMO', name: 'Demo AG', quantity: '10.00000000', price_start: '100.0000', price_end: '102.5000',
      delta_eur: '-25.000000', delta_pct: '-2.50'},
    {ticker: 'NONE', name: 'Ohne Kurs', quantity: '0.12345678', price_start: null, price_end: null,
      delta_eur: null, delta_pct: null}
  ]
};

describe('TouchReportComponent', () => {
  let fixture: ComponentFixture<TouchReportComponent>;
  const markReportRead = vi.fn();

  function render(report$: Observable<PortfolioReport | null>): HTMLElement {
    TestBed.configureTestingModule({
      imports: [TouchReportComponent],
      providers: [
        provideRouter([]),
        {provide: PortfolioService, useValue: {getLatestReport: () => report$, markReportRead}}
      ]
    });
    fixture = TestBed.createComponent(TouchReportComponent);
    TestBed.tick();
    fixture.detectChanges();
    return fixture.nativeElement;
  }

  const text = (el: Element) => (el.textContent ?? '').replace(/\s+/g, ' ');

  beforeEach(() => {
    markReportRead.mockReset();
    vi.useFakeTimers();
  });

  afterEach(() => vi.useRealTimers());

  it('shows month, totals and one row per stock', () => {
    const el = render(of(REPORT));
    expect(text(el)).toContain('Portfolio-Bericht November 2026');
    expect(text(el)).toContain('Wertänderung inkl. Käufe/Verkäufe');
    expect(text(el)).toContain('1.000,00 €');
    expect(text(el)).toContain('+25,00 €');
    expect(text(el)).toContain('+2,50 %');
    const rows = el.querySelectorAll('tbody tr');
    expect(rows.length).toBe(2);
    expect(text(rows[0])).toContain('-25,00 €');
    expect(text(rows[1])).toContain('0,12345678');
    expect(text(rows[1])).toContain('–');
    expect(text(el)).not.toContain('NaN');
  });

  it('marks an unread report once', () => {
    render(of(REPORT));
    fixture.detectChanges();
    TestBed.tick();
    expect(markReportRead).toHaveBeenCalledTimes(1);
    expect(markReportRead).toHaveBeenCalledWith(2026, 11);
  });

  it('does not mark a report that was read before', () => {
    render(of({...REPORT, read: true}));
    expect(markReportRead).not.toHaveBeenCalled();
  });

  it.each([
    ['loading', NEVER, 'Bericht wird geladen'],
    ['error', throwError(() => new Error('down')), 'Bericht nicht erreichbar'],
    ['empty', of(null), 'Noch kein Bericht vorhanden'],
    ['ready', of(REPORT), 'Demo AG']
  ] as [string, Observable<PortfolioReport | null>, string][])('offers Home when %s', (state, report$, message) => {
    const el = render(report$);
    expect(text(el)).toContain(message);
    expect(el.querySelector('a.report__home')?.getAttribute('href')).toBe('/touch');
    expect(markReportRead).toHaveBeenCalledTimes(state === 'ready' ? 1 : 0);
  });

  it('returns to the dashboard after five minutes without touch', () => {
    render(of(REPORT));
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    vi.advanceTimersByTime(IDLE_MS - 1000);
    document.dispatchEvent(new Event('pointerdown'));
    vi.advanceTimersByTime(IDLE_MS - 1);
    expect(navigate).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(navigate).toHaveBeenCalledWith(['/touch']);
  });

  it('does not navigate after it was left', () => {
    render(of(REPORT));
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    fixture.destroy();
    vi.advanceTimersByTime(IDLE_MS);
    expect(navigate).not.toHaveBeenCalled();
  });
});
