import {TestBed} from '@angular/core/testing';
import {provideHttpClient} from '@angular/common/http';
import {HttpTestingController, provideHttpClientTesting} from '@angular/common/http/testing';
import {environment} from '../../../environments/environment';
import {PortfolioReport} from '../models/portfolio.model';
import {PortfolioService} from './portfolio.service';

const LATEST = `${environment.portfolioApiUrl}/api/v1/portfolio/report/latest`;
const READ = `${environment.portfolioApiUrl}/api/v1/portfolio/report/2026/11/read`;
const report = (read: boolean) => ({year: 2026, month: 11, read} as PortfolioReport);

describe('PortfolioService report', () => {
  let service: PortfolioService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({providers: [provideHttpClient(), provideHttpClientTesting()]});
    service = TestBed.inject(PortfolioService);
    http = TestBed.inject(HttpTestingController);
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    http.verify();
  });

  it('turns 404 into null and passes other errors on', () => {
    const next = vi.fn();
    const error = vi.fn();
    service.getLatestReport().subscribe({next, error});
    http.expectOne(LATEST).flush(null, {status: 404, statusText: 'Not Found'});
    expect(next).toHaveBeenCalledWith(null);

    service.getLatestReport().subscribe({next, error});
    http.expectOne(LATEST).flush(null, {status: 500, statusText: 'Error'});
    expect(error).toHaveBeenCalledTimes(1);
  });

  it('keeps polling after a failed request', () => {
    const seen: (PortfolioReport | null)[] = [];
    const sub = service.latestReport$.subscribe(r => seen.push(r));
    vi.advanceTimersByTime(0);
    http.expectOne(LATEST).error(new ProgressEvent('error'));
    vi.advanceTimersByTime(300_000);
    http.expectOne(LATEST).flush(report(false));
    expect(seen).toEqual([null, report(false)]);
    sub.unsubscribe();
  });

  it('reloads the report as soon as it is marked as read', () => {
    const seen: (PortfolioReport | null)[] = [];
    const sub = service.latestReport$.subscribe(r => seen.push(r));
    vi.advanceTimersByTime(0);
    http.expectOne(LATEST).flush(report(false));

    service.markReportRead(2026, 11);
    const request = http.expectOne(READ);
    expect(request.request.method).toBe('POST');
    request.flush(null, {status: 204, statusText: 'No Content'});
    http.expectOne(LATEST).flush(report(true));

    expect(seen.at(-1)).toEqual(report(true));
    sub.unsubscribe();
  });

  it('swallows a failed read request', () => {
    service.markReportRead(2026, 11);
    http.expectOne(READ).error(new ProgressEvent('error'));
  });
});
