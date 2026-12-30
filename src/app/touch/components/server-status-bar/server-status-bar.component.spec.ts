import {TestBed} from '@angular/core/testing';
import {provideRouter} from '@angular/router';
import {NEVER, Observable, of} from 'rxjs';
import {ServerAlert} from '../../models/server-status.model';
import {ServerStatusService} from '../../services/server-status.service';
import {ServerStatusBarComponent} from './server-status-bar.component';

const alert = (level: 'high' | 'low') => ({name: 'A', level} as ServerAlert);

function render(cpuPercent$: Observable<number | null>, alerts$: Observable<ServerAlert[] | null>): HTMLElement {
  TestBed.configureTestingModule({
    imports: [ServerStatusBarComponent],
    providers: [provideRouter([]), {provide: ServerStatusService, useValue: {cpuPercent$, alerts$}}]
  });
  const fixture = TestBed.createComponent(ServerStatusBarComponent);
  fixture.detectChanges();
  return fixture.nativeElement;
}

describe('ServerStatusBarComponent', () => {
  it.each([
    [17.4, '17 %', 'ok'], [69.6, '70 %', 'warn'], [70, '70 %', 'warn'], [90, '90 %', 'bad']
  ])('shows a CPU load of %s as %s (%s)', (value, label, level) => {
    const cpu = render(of(value), of([])).querySelector('.status__cpu')!;
    expect(cpu.textContent).toContain(label);
    expect(cpu.classList).toContain(`is-${level}`);
  });

  it.each([
    [[], 'Keine Alerts', 'ok'],
    [[alert('low')], '1 Alert', 'warn'],
    [[alert('high'), alert('low')], '2 Alerts', 'bad'],
    [null, 'Alerts nicht verfügbar', 'unknown']
  ] as [ServerAlert[] | null, string, string][])('links to the details (%#)', (alerts, label, level) => {
    const link = render(of(1), of(alerts)).querySelector('a')!;
    expect(link.textContent?.trim()).toContain(label);
    expect(link.classList).toContain(`is-${level}`);
    expect(link.getAttribute('href')).toBe('/touch/alerts');
  });

  it('shows an unavailable CPU load', () => {
    expect(render(of(null), of([])).querySelector('.status__cpu')?.textContent).toContain('nicht verfügbar');
  });

  it('does not claim that there are no alerts while loading', () => {
    expect(render(NEVER, NEVER).textContent).not.toContain('Keine Alerts');
  });
});
