import {ComponentFixture, TestBed} from '@angular/core/testing';
import {provideHttpClient, withXhr} from '@angular/common/http';
import {HttpTestingController, provideHttpClientTesting, TestRequest} from '@angular/common/http/testing';
import {provideRouter} from '@angular/router';

import {ArithmeticSessionComponent} from './arithmetic-session.component';
import {ArithmeticSession} from '../../model/arithmetic-session';
import {ArithmeticProblem} from '../../model/arithmetic-problem';
import {ArithmeticSettings} from '../../model/arithmetic-settings';
import {SessionStatus} from '../../model/arithmetic-enums';
import {environment} from '../../../../environments/environment';

const API = `${environment.apiUrl}/mental_arithmetic`;

describe('ArithmeticSessionComponent', () => {
  let component: ArithmeticSessionComponent;
  let fixture: ComponentFixture<ArithmeticSessionComponent>;
  let http: HttpTestingController;
  /** What the backend has stored; every response is a copy of it. */
  let stored: ArithmeticSession;

  function problem(i: number): ArithmeticProblem {
    return {id: `p${i}`, expression: `${i} + 1`, answer: i + 1, userAnswer: null, isCorrect: null, timeSpent: 0,
      answeredAt: null} as ArithmeticProblem;
  }

  function newSession(id: string, count: number): ArithmeticSession {
    return {id, status: SessionStatus.CREATED, problems: Array.from({length: count}, (_, i) => problem(i)),
      currentProblemIndex: 0, score: 0, correctAnswers: 0, incorrectAnswers: 0, problemsCompleted: 0,
      totalProblems: count, accuracy: 0} as unknown as ArithmeticSession;
  }

  function reply(req: TestRequest): void {
    req.flush(structuredClone(stored));
  }

  function expectPut(): TestRequest {
    return http.expectOne(r => r.method === 'PUT' && r.url === `${API}/sessions/${stored.id}`);
  }

  function flushPut(): void {
    const req = expectPut();
    const body = structuredClone(req.request.body) as ArithmeticSession;
    const done = body.problems.filter(p => p.isCorrect !== null);
    const correct = done.filter(p => p.isCorrect).length;
    stored = {...stored, problems: body.problems, currentProblemIndex: body.currentProblemIndex, score: correct,
      correctAnswers: correct, incorrectAnswers: done.length - correct, problemsCompleted: done.length,
      accuracy: done.length ? correct * 100 / done.length : 0};
    reply(req);
  }

  function flushTransition(name: 'start' | 'pause' | 'resume' | 'complete', status: SessionStatus): void {
    const req = http.expectOne(`${API}/sessions/${stored.id}/${name}`);
    stored = {...stored, status};
    reply(req);
  }

  function begin(id: string, count: number): void {
    stored = newSession(id, count);
    reply(http.expectOne(r => r.method === 'POST' && r.url === `${API}/sessions`));
    flushTransition('start', SessionStatus.ACTIVE);
    fixture.detectChanges();
  }

  function setup(count: number, timeLimit: number | null = null): void {
    fixture = TestBed.createComponent(ArithmeticSessionComponent);
    component = fixture.componentInstance;
    // The service loads and caches the settings when it is created with the component
    http.expectOne(`${API}/settings`).flush({timeLimit, problemCount: count, operations: []} as unknown as ArithmeticSettings);
    fixture.detectChanges();
    begin('s1', count);
  }

  function answer(value: number): void {
    component.answerForm.setValue({userAnswer: value});
    component.onSubmitAnswer();
  }

  function button(label: string): HTMLButtonElement | undefined {
    fixture.detectChanges();
    return Array.from<HTMLButtonElement>(fixture.nativeElement.querySelectorAll('button'))
      .find(b => b.textContent!.includes(label));
  }

  beforeEach(() => {
    vi.useFakeTimers();
    TestBed.configureTestingModule({
      imports: [ArithmeticSessionComponent],
      providers: [provideHttpClient(withXhr()), provideHttpClientTesting(), provideRouter([])]
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('saves an answer that is given after a pause', () => {
    setup(3);
    component.pauseSession();
    flushTransition('pause', SessionStatus.PAUSED);
    component.resumeSession();
    flushTransition('resume', SessionStatus.ACTIVE);

    answer(1);
    flushPut();

    expect(stored.problems[0].userAnswer).toBe(1);
    expect(component.currentScore).toBe(1);
  });

  it('keeps the position in the training across a pause', () => {
    setup(3);
    answer(1);
    flushPut();
    vi.advanceTimersByTime(2000);
    expect(component.currentProblemNumber).toBe(2);

    component.pauseSession();
    flushTransition('pause', SessionStatus.PAUSED);
    component.resumeSession();
    flushTransition('resume', SessionStatus.ACTIVE);

    expect(component.currentProblemNumber).toBe(2);
    expect(component.currentProblem?.id).toBe('p1');
  });

  it('saves a skipped last problem as wrong before completing', () => {
    setup(2);
    answer(1);
    flushPut();
    vi.advanceTimersByTime(2000);

    component.skipProblem();
    flushPut();
    vi.advanceTimersByTime(0);
    flushPut();
    flushTransition('complete', SessionStatus.COMPLETED);

    expect(stored.problems[1].isCorrect).toBe(false);
    expect(component.currentAccuracy).toBe(50);
  });

  it('saves a skip right away', () => {
    setup(3);
    component.skipProblem();
    flushPut();
    expect(stored.problems[0].isCorrect).toBe(false);
  });

  it('moves on by exactly one problem when skipping during the feedback', () => {
    setup(4);
    answer(1);
    flushPut();
    component.skipProblem();
    expect(component.currentProblemNumber).toBe(2);
    vi.advanceTimersByTime(5000);

    expect(component.currentProblemNumber).toBe(2);
    expect(component.currentSession?.problems[0].isCorrect).toBe(true);
  });

  it('stops the time limit and the problem time during a pause', () => {
    setup(3, 1);
    vi.advanceTimersByTime(10_000);
    component.pauseSession();
    flushTransition('pause', SessionStatus.PAUSED);
    vi.advanceTimersByTime(120_000);
    component.resumeSession();
    flushTransition('resume', SessionStatus.ACTIVE);
    vi.advanceTimersByTime(5_000);

    expect(component.isSessionCompleted).toBe(false);
    expect(component.timeRemaining).toBe(45_000);
    expect(component.currentProblem?.timeSpent).toBe(15_000);
  });

  it('does not move on while paused', () => {
    setup(3);
    answer(1);
    flushPut();
    component.pauseSession();
    flushTransition('pause', SessionStatus.PAUSED);
    vi.advanceTimersByTime(10_000);
    expect(component.currentProblemNumber).toBe(1);

    component.resumeSession();
    flushTransition('resume', SessionStatus.ACTIVE);
    expect(component.currentProblemNumber).toBe(2);
  });

  it('ends a training whose time is up', () => {
    setup(3, 1);
    vi.advanceTimersByTime(60_000);
    expect(expectPutStatus()).toBe(SessionStatus.TIMED_OUT);
    flushTransition('complete', SessionStatus.TIMED_OUT);
    expect(component.isSessionCompleted).toBe(true);
  });

  function expectPutStatus(): SessionStatus {
    const req = expectPut();
    const status = req.request.body.status as SessionStatus;
    reply(req);
    return status;
  }

  it('offers a retry when an answer cannot be saved', () => {
    setup(3);
    answer(1);
    expectPut().error(new ProgressEvent('error'));
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role=alert]')?.textContent).toContain('nicht gespeichert');

    button('Erneut versuchen')!.click();
    flushPut();
    vi.advanceTimersByTime(2000);
    fixture.detectChanges();

    expect(stored.problems[0].userAnswer).toBe(1);
    expect(component.currentProblemNumber).toBe(2);
    expect(fixture.nativeElement.querySelector('[role=alert]')).toBeNull();
  });

  it('offers a retry when the training cannot be completed', () => {
    setup(1);
    answer(1);
    flushPut();
    vi.advanceTimersByTime(2000);
    expectPut().error(new ProgressEvent('error'));

    button('Erneut versuchen')!.click();
    flushPut();
    flushTransition('complete', SessionStatus.COMPLETED);

    expect(component.currentSession?.status).toBe(SessionStatus.COMPLETED);
    expect(button('Erneut versuchen')).toBeUndefined();
  });

  it('starts a new training from the result screen', () => {
    setup(1);
    answer(1);
    flushPut();
    vi.advanceTimersByTime(2000);
    flushPut();
    flushTransition('complete', SessionStatus.COMPLETED);

    button('Neu starten')!.click();
    begin('s2', 2);

    expect(component.isSessionCompleted).toBe(false);
    expect(component.currentSession?.id).toBe('s2');
    expect(component.currentProblemNumber).toBe(1);
    expect(component.answerForm.enabled).toBe(true);
  });
});
