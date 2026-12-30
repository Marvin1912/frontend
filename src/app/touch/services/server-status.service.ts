import {inject, Injectable} from '@angular/core';
import {HttpClient} from '@angular/common/http';
import {Observable, catchError, map, of, shareReplay, switchMap, timeout, timer} from 'rxjs';
import {environment} from '../../../environments/environment';
import {
  PrometheusAlert,
  PrometheusAlertsResponse,
  PrometheusQueryResponse,
  ServerAlert
} from '../models/server-status.model';

const REFRESH_MS = 30_000;
const TIMEOUT_MS = 10_000;
const CPU_QUERY = '100 * (1 - avg(rate(node_cpu_seconds_total{mode="idle"}[2m])))';

/** "none" covers the always firing Watchdog and the InfoInhibitor helper. */
const HIDDEN_SEVERITIES = ['none', 'info'];
/** Not a fault, and already shown by the plants tile. */
const HIDDEN_ALERTS = ['NeedsWater'];
const HIGH_SEVERITIES = ['critical', 'error'];

@Injectable({
  providedIn: 'root'
})
export class ServerStatusService {

  private api = `${environment.prometheusUrl}/api/v1`;
  private http = inject(HttpClient);

  /** CPU load of the server averaged over two minutes; null if it is unavailable. */
  cpuPercent$: Observable<number | null> = this.poll(() =>
    this.http.get<PrometheusQueryResponse>(`${this.api}/query`, {params: {query: CPU_QUERY}}).pipe(
      map(response => {
        const value = parseFloat(response.data.result[0]?.value[1]);
        return Number.isFinite(value) ? value : null;
      })
    ));

  /** Relevant firing alerts, most severe and then newest first; null if Prometheus is unavailable. */
  alerts$: Observable<ServerAlert[] | null> = this.poll(() =>
    this.http.get<PrometheusAlertsResponse>(`${this.api}/alerts`).pipe(
      map(response => response.data.alerts
        .filter(alert => this.isRelevant(alert))
        .map(alert => this.toServerAlert(alert))
        .sort((a, b) => a.level === b.level
          ? Date.parse(b.activeAt) - Date.parse(a.activeAt)
          : a.level === 'high' ? -1 : 1))
    ));

  private poll<T>(request: () => Observable<T>): Observable<T | null> {
    return timer(0, REFRESH_MS).pipe(
      switchMap(() => request().pipe(
        timeout(TIMEOUT_MS),
        catchError(() => of(null))
      )),
      shareReplay({bufferSize: 1, refCount: true})
    );
  }

  private isRelevant(alert: PrometheusAlert): boolean {
    return alert.state === 'firing'
      && !HIDDEN_SEVERITIES.includes(alert.labels['severity'])
      && !HIDDEN_ALERTS.includes(alert.labels['alertname']);
  }

  private toServerAlert(alert: PrometheusAlert): ServerAlert {
    const severity = alert.labels['severity'] ?? '';
    return {
      name: alert.labels['alertname'],
      severity,
      level: HIGH_SEVERITIES.includes(severity) ? 'high' : 'low',
      summary: alert.annotations['summary'] ?? '',
      description: alert.annotations['description'] ?? '',
      activeAt: alert.activeAt
    };
  }
}
