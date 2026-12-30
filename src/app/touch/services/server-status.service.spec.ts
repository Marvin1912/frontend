import {TestBed} from '@angular/core/testing';
import {provideHttpClient} from '@angular/common/http';
import {HttpTestingController, provideHttpClientTesting} from '@angular/common/http/testing';
import {environment} from '../../../environments/environment';
import {ServerAlert} from '../models/server-status.model';
import {ServerStatusService} from './server-status.service';

const ALERTS = `${environment.prometheusUrl}/api/v1/alerts`;
const QUERY = `${environment.prometheusUrl}/api/v1/query`;

const alert = (alertname: string, severity: string, state = 'firing', activeAt = '2026-12-30T08:00:00Z') => ({
  labels: {alertname, severity}, annotations: {summary: `${alertname} summary`, description: `${alertname} text`}, state, activeAt
});
const alerts = (...items: unknown[]) => ({status: 'success', data: {alerts: items}});
const cpu = (...values: string[]) => ({status: 'success', data: {result: values.map(v => ({metric: {}, value: [1, v]}))}});

describe('ServerStatusService', () => {
  let service: ServerStatusService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({providers: [provideHttpClient(), provideHttpClientTesting()]});
    service = TestBed.inject(ServerStatusService);
    http = TestBed.inject(HttpTestingController);
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    http.verify();
  });

  function loadAlerts(...items: unknown[]): ServerAlert[] | null | undefined {
    let seen: ServerAlert[] | null | undefined;
    const sub = service.alerts$.subscribe(a => seen = a);
    vi.advanceTimersByTime(0);
    http.expectOne(ALERTS).flush(alerts(...items));
    sub.unsubscribe();
    return seen;
  }

  it('hides pending, informational and plant alerts', () => {
    expect(loadAlerts(
      alert('Watchdog', 'none'), alert('InfoInhibitor', 'none'), alert('CPUThrottlingHigh', 'info'),
      alert('NeedsWater', 'error'), alert('KubePodCrashLooping', 'warning', 'pending')
    )).toEqual([]);
  });

  it('maps firing alerts, most severe and then newest first', () => {
    const seen = loadAlerts(
      alert('Old', 'warning', 'firing', '2026-12-30T06:00:00Z'), alert('New', 'warning', 'firing', '2026-12-30T07:00:00Z'),
      alert('SensorSilent', 'error', 'firing', '2026-12-30T05:00:00Z'), alert('NodeDown', 'critical', 'firing', '2026-12-30T04:00:00Z')
    );
    expect(seen?.map(a => [a.name, a.level])).toEqual(
      [['SensorSilent', 'high'], ['NodeDown', 'high'], ['New', 'low'], ['Old', 'low']]);
    expect(seen?.[0]).toEqual({
      name: 'SensorSilent', severity: 'error', level: 'high', summary: 'SensorSilent summary',
      description: 'SensorSilent text', activeAt: '2026-12-30T05:00:00Z'
    });
  });

  it('keeps alerts without severity or annotations', () => {
    const seen = loadAlerts({labels: {alertname: 'Custom'}, annotations: {}, state: 'firing', activeAt: '2026-12-30T05:00:00Z'});
    expect(seen).toEqual([
      {name: 'Custom', severity: '', level: 'low', summary: '', description: '', activeAt: '2026-12-30T05:00:00Z'}
    ]);
  });

  it('emits null when the alerts cannot be loaded and recovers', () => {
    const seen: (ServerAlert[] | null)[] = [];
    const sub = service.alerts$.subscribe(a => seen.push(a));
    vi.advanceTimersByTime(0);
    http.expectOne(ALERTS).error(new ProgressEvent('error'));
    vi.advanceTimersByTime(30_000);
    http.expectOne(ALERTS).flush(alerts());
    expect(seen).toEqual([null, []]);
    sub.unsubscribe();
  });

  it('gives up on a request that hangs', () => {
    const seen: (ServerAlert[] | null)[] = [];
    const sub = service.alerts$.subscribe(a => seen.push(a));
    vi.advanceTimersByTime(0);
    expect(http.expectOne(ALERTS).cancelled).toBe(false);
    vi.advanceTimersByTime(10_000);
    expect(seen).toEqual([null]);
    sub.unsubscribe();
  });

  it('reads the CPU load and treats missing or invalid values and failures as unavailable', () => {
    const seen: (number | null)[] = [];
    const sub = service.cpuPercent$.subscribe(v => seen.push(v));
    const next = () => http.expectOne(r => r.url === QUERY);
    vi.advanceTimersByTime(0);
    const first = next();
    expect(first.request.params.get('query')).toContain('node_cpu_seconds_total');
    first.flush(cpu('17.4'));
    vi.advanceTimersByTime(30_000);
    next().flush(cpu());
    vi.advanceTimersByTime(30_000);
    next().flush(cpu('NaN'));
    vi.advanceTimersByTime(30_000);
    next().flush('x', {status: 503, statusText: 'Unavailable'});
    expect(seen).toEqual([17.4, null, null, null]);
    sub.unsubscribe();
  });
});
