import {TestBed} from '@angular/core/testing';
import {provideRouter} from '@angular/router';
import {NEVER, Observable, of} from 'rxjs';
import {PortfolioReport} from '../../models/portfolio.model';
import {PortfolioService} from '../../services/portfolio.service';
import {PortfolioTileComponent} from './portfolio-tile.component';

const report = (read: boolean) => ({year: 2026, month: 11, read} as PortfolioReport);

function render(latestReport$: Observable<PortfolioReport | null>): HTMLElement {
  TestBed.configureTestingModule({
    imports: [PortfolioTileComponent],
    providers: [
      provideRouter([]),
      {
        provide: PortfolioService,
        useValue: {
          portfolioValue$: of({total_value: '1000.00', currency: 'EUR', as_of: '2026-12-01T10:00:00Z'}),
          bitcoinValue$: of({
            ticker: 'BTC-EUR', name: 'Bitcoin', quantity: '1', current_price: '10', current_value: '10',
            percentage_of_portfolio: '1.00'
          }),
          latestReport$
        }
      }
    ]
  });
  const fixture = TestBed.createComponent(PortfolioTileComponent);
  fixture.detectChanges();
  return fixture.nativeElement;
}

describe('PortfolioTileComponent', () => {
  it('highlights an unread report and links to it', () => {
    const el = render(of(report(false)));
    expect(el.querySelector('.tile--unread')).not.toBeNull();
    expect(el.textContent).toContain('Neuer Bericht');
    expect(el.querySelector('a')?.getAttribute('href')).toBe('/touch/report');
  });

  it('still links to a report that was read, without highlighting it', () => {
    const el = render(of(report(true)));
    expect(el.querySelector('.tile--unread')).toBeNull();
    expect(el.textContent).not.toContain('Neuer Bericht');
    expect(el.querySelector('a')?.getAttribute('href')).toBe('/touch/report');
  });

  it('is a plain tile without a report', () => {
    const el = render(of(null));
    expect(el.querySelector('.tile--unread')).toBeNull();
    expect(el.querySelector('a')).toBeNull();
    expect(el.textContent).toContain('1.000,00');
  });

  it('shows the values while the report is still loading', () => {
    const el = render(NEVER);
    expect(el.textContent).toContain('1.000,00');
    expect(el.querySelector('a')).toBeNull();
  });
});
