import {TestBed} from '@angular/core/testing';
import {provideHttpClient, withXhr} from '@angular/common/http';
import {HttpTestingController, provideHttpClientTesting} from '@angular/common/http/testing';

import {StorageService} from './storage.service';
import {environment} from '../../../environments/environment';

const SESSIONS = `${environment.apiUrl}/mental_arithmetic/sessions`;

describe('StorageService.clearAllSessions', () => {
  let http: HttpTestingController;
  let events: string[];

  beforeEach(() => {
    TestBed.configureTestingModule({providers: [provideHttpClient(withXhr()), provideHttpClientTesting()]});
    http = TestBed.inject(HttpTestingController);
    events = [];
    TestBed.inject(StorageService).clearAllSessions()
      .subscribe({next: () => events.push('next'), error: () => events.push('error')});
  });

  afterEach(() => http.verify());

  it('reports success only after every session is deleted', () => {
    http.expectOne(SESSIONS).flush([{id: 'a'}, {id: 'b'}]);
    http.expectOne(`${SESSIONS}/a`).flush(null);
    expect(events).toEqual([]);
    http.expectOne(`${SESSIONS}/b`).flush(null);
    expect(events).toEqual(['next']);
  });

  it('reports a failed deletion after the others are done', () => {
    http.expectOne(SESSIONS).flush([{id: 'a'}, {id: 'b'}]);
    http.expectOne(`${SESSIONS}/a`).flush('x', {status: 500, statusText: 'Error'});
    expect(events).toEqual([]);
    http.expectOne(`${SESSIONS}/b`).flush(null);
    expect(events).toEqual(['error']);
  });

  it('succeeds without sessions', () => {
    http.expectOne(SESSIONS).flush([]);
    expect(events).toEqual(['next']);
  });

  it('reports a failure to load the sessions', () => {
    http.expectOne(SESSIONS).flush('x', {status: 500, statusText: 'Error'});
    expect(events).toEqual(['error']);
  });
});
