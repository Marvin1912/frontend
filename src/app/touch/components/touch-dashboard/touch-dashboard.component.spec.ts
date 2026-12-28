import {ComponentFixture, TestBed} from '@angular/core/testing';
import {provideHttpClient, withXhr} from '@angular/common/http';
import {HttpTestingController, provideHttpClientTesting} from '@angular/common/http/testing';
import {provideRouter} from '@angular/router';

import {TouchDashboardComponent} from './touch-dashboard.component';
import {environment} from '../../../../environments/environment';

const READINGS = `${environment.apiUrl}/climate/readings`;
const HOURLY = `${environment.apiUrl}/climate/forecast/hourly`;
const FAILURE = {status: 503, statusText: 'Unavailable'};

describe('TouchDashboardComponent', () => {
  let fixture: ComponentFixture<TouchDashboardComponent>;
  let http: HttpTestingController;

  const readings = [
    {sensorId: 'o', label: 'Outside', location: 'outdoor', temperatureC: 3, humidityPct: 80, measuredAt: new Date().toISOString()},
    {sensorId: 'i', label: 'Kitchen', location: 'indoor', temperatureC: 21, humidityPct: 45, measuredAt: new Date().toISOString()}
  ];

  beforeEach(() => {
    vi.useFakeTimers();
    TestBed.configureTestingModule({
      imports: [TouchDashboardComponent],
      providers: [provideHttpClient(withXhr()), provideHttpClientTesting(), provideRouter([])]
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(TouchDashboardComponent);
    fixture.detectChanges();
    vi.advanceTimersByTime(0);
  });

  afterEach(() => {
    fixture.destroy();
    vi.useRealTimers();
  });

  function text(): string {
    vi.advanceTimersByTime(0);
    fixture.detectChanges();
    return fixture.nativeElement.querySelector('.dashboard__climate').textContent;
  }

  it('shows the readings when the forecast fails', () => {
    http.expectOne(READINGS).flush(readings);
    http.expectOne(HOURLY).flush('x', FAILURE);
    expect(text()).toContain('Kitchen');
    expect(text()).toContain('Outside');
  });

  it('does not wait for the forecast', () => {
    http.expectOne(READINGS).flush(readings);
    expect(text()).toContain('Kitchen');
  });

  it('reports failed readings', () => {
    http.expectOne(HOURLY).flush([]);
    http.expectOne(READINGS).flush('x', FAILURE);
    expect(text()).toContain('Climate service unreachable');
  });

  it('reports a later failure and recovers from it', () => {
    http.expectOne(HOURLY).flush([]);
    http.expectOne(READINGS).flush(readings);
    expect(text()).toContain('Kitchen');

    vi.advanceTimersByTime(60_000);
    http.expectOne(READINGS).flush('x', FAILURE);
    expect(text()).toContain('Climate service unreachable');

    vi.advanceTimersByTime(60_000);
    http.expectOne(READINGS).flush(readings);
    expect(text()).toContain('Kitchen');
  });
});
