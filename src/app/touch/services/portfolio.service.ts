import {inject, Injectable} from '@angular/core';
import {HttpClient, HttpErrorResponse} from '@angular/common/http';
import {EMPTY, Observable, Subject, catchError, merge, of, shareReplay, switchMap, throwError, timer} from 'rxjs';
import {environment} from '../../../environments/environment';
import {BitcoinValue, PortfolioReport, PortfolioValue} from '../models/portfolio.model';

@Injectable({
  providedIn: 'root'
})
export class PortfolioService {

  private host = environment.portfolioApiUrl;
  private http = inject(HttpClient);
  private reportRead$ = new Subject<void>();

  portfolioValue$: Observable<PortfolioValue> = timer(0, 300_000).pipe(
    switchMap(() => this.http.get<PortfolioValue>(`${this.host}/api/v1/portfolio/value`).pipe(
      catchError(() => EMPTY)
    )),
    shareReplay({bufferSize: 1, refCount: true})
  );

  bitcoinValue$: Observable<BitcoinValue> = timer(0, 300_000).pipe(
    switchMap(() => this.http.get<BitcoinValue>(`${this.host}/api/v1/portfolio/bitcoin`).pipe(
      catchError(() => EMPTY)
    )),
    shareReplay({bufferSize: 1, refCount: true})
  );

  /** Latest report for the tile; null if there is none or the request failed. */
  latestReport$: Observable<PortfolioReport | null> = merge(timer(0, 300_000), this.reportRead$).pipe(
    switchMap(() => this.getLatestReport().pipe(catchError(() => of(null)))),
    shareReplay({bufferSize: 1, refCount: true})
  );

  /** Emits null if there is no report yet; other failures are passed on. */
  getLatestReport(): Observable<PortfolioReport | null> {
    return this.http.get<PortfolioReport>(`${this.host}/api/v1/portfolio/report/latest`).pipe(
      catchError((error: HttpErrorResponse) => error.status === 404 ? of(null) : throwError(() => error))
    );
  }

  /** Runs independently of the caller, so leaving the report page does not cancel it. */
  markReportRead(year: number, month: number): void {
    this.http.post<void>(`${this.host}/api/v1/portfolio/report/${year}/${month}/read`, null).pipe(
      catchError(() => EMPTY)
    ).subscribe(() => this.reportRead$.next());
  }
}
