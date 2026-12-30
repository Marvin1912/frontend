import {TestBed} from '@angular/core/testing';
import {provideRouter, Router} from '@angular/router';
import {Observable, of} from 'rxjs';
import {ServerAlert} from '../../models/server-status.model';
import {ServerStatusService} from '../../services/server-status.service';
import {TouchAlertsComponent} from './touch-alerts.component';

const sample: ServerAlert = {
  name: 'SensorSilent', severity: 'error', level: 'high', summary: 'Küche sends no data',
  description: 'Check the battery.', activeAt: '2026-12-30T05:00:00Z'
};

function create(alerts$: Observable<ServerAlert[] | null>) {
  TestBed.configureTestingModule({
    imports: [TouchAlertsComponent],
    providers: [provideRouter([]), {provide: ServerStatusService, useValue: {alerts$}}]
  });
  const fixture = TestBed.createComponent(TouchAlertsComponent);
  fixture.detectChanges();
  return fixture;
}

describe('TouchAlertsComponent', () => {
  it('lists the details of each alert', () => {
    const text = create(of([sample])).nativeElement.querySelector('.alerts__item').textContent;
    for (const part of ['SensorSilent', 'error', 'Küche sends no data', 'Check the battery.', 'seit']) {
      expect(text).toContain(part);
    }
  });

  it('tells no alerts and an unreachable Prometheus apart', () => {
    expect(create(of([])).nativeElement.textContent).toContain('Keine Alerts');
    TestBed.resetTestingModule();
    const text = create(of(null)).nativeElement.textContent;
    expect(text).toContain('nicht erreichbar');
    expect(text).not.toContain('Keine Alerts');
  });

  it('returns to the dashboard after a minute', () => {
    vi.useFakeTimers();
    const fixture = create(of([]));
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    vi.advanceTimersByTime(59_000);
    expect(navigate).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1_000);
    expect(navigate).toHaveBeenCalledWith(['/touch']);
    fixture.destroy();
    vi.useRealTimers();
  });
});
