import {TestBed} from '@angular/core/testing';
import {of, throwError} from 'rxjs';
import {provideRouter} from '@angular/router';

import {ArithmeticListComponent} from './arithmetic-list.component';
import {ArithmeticService} from '../../services/arithmetic.service';
import {ArithmeticSession} from '../../model/arithmetic-session';

describe('ArithmeticListComponent', () => {
  const session = {id: 's1', accuracy: 700 / 9, score: 7, totalProblems: 9, problemsCompleted: 9, totalTimeSpent: 0,
    problems: [], settings: {difficulty: 'EASY', operations: []}} as unknown as ArithmeticSession;
  const service = {
    loadSessionsFromStorage: vi.fn(() => of([session])),
    clearAllSessionsFromStorage: vi.fn(() => throwError(() => new Error('x'))),
    formatTime: () => '0:00'
  };

  beforeEach(() => {
    vi.clearAllMocks();
    TestBed.configureTestingModule({
      imports: [ArithmeticListComponent],
      providers: [provideRouter([]), {provide: ArithmeticService, useValue: service}]
    });
  });

  it('rounds the accuracy in the table and in the details', () => {
    const fixture = TestBed.createComponent(ArithmeticListComponent);
    fixture.detectChanges();
    fixture.componentInstance.expandedSession = 's1';
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.col-accuracy:not(th)').textContent.trim()).toBe('77.8%');
    expect(fixture.nativeElement.querySelector('.session-info').textContent).toContain('77.8%');
    expect(fixture.nativeElement.textContent).not.toContain('77.77');
  });

  it('reloads the list when not every session could be deleted', () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    const fixture = TestBed.createComponent(ArithmeticListComponent);
    fixture.detectChanges();
    fixture.componentInstance.clearAllSessions();
    expect(service.loadSessionsFromStorage).toHaveBeenCalledTimes(2);
  });
});
