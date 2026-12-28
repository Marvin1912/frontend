import { Injectable } from '@angular/core';
import { Observable, catchError, forkJoin, map, of, switchMap } from 'rxjs';
import { ArithmeticSession } from '../model/arithmetic-session';
import { ArithmeticSettings } from '../model/arithmetic-settings';
import { ArithmeticApiService } from './arithmetic-api.service';

@Injectable({
  providedIn: 'root'
})
export class StorageService {

  constructor(private apiService: ArithmeticApiService) {}

  saveSession(session: ArithmeticSession): Observable<ArithmeticSession> {
    return this.apiService.updateSession(session);
  }

  loadSessions(): Observable<ArithmeticSession[]> {
    return this.apiService.getSessions();
  }

  deleteSession(sessionId: string): Observable<void> {
    return this.apiService.deleteSession(sessionId);
  }

  /** Emits once every deletion is done; fails afterwards if one of them failed. */
  clearAllSessions(): Observable<void> {
    return this.apiService.getSessions().pipe(
      switchMap(sessions => sessions.length
        ? forkJoin(sessions.map(s => this.apiService.deleteSession(s.id).pipe(
            map(() => true),
            catchError(() => of(false))
          )))
        : of([])),
      map(results => {
        const failed = results.filter(deleted => !deleted).length;
        if (failed > 0) {
          throw new Error(`${failed} of ${results.length} sessions could not be deleted`);
        }
      })
    );
  }

  saveSettings(settings: ArithmeticSettings): Observable<ArithmeticSettings> {
    return this.apiService.updateSettings(settings);
  }

  loadSettings(): Observable<ArithmeticSettings> {
    return this.apiService.getSettings();
  }
}
