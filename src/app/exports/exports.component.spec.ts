import {TestBed} from '@angular/core/testing';
import {MatSnackBar} from '@angular/material/snack-bar';
import {provideRouter} from '@angular/router';
import {throwError} from 'rxjs';

import {ExportsComponent} from './exports.component';
import {ExportService} from './services/export.service';

describe('ExportsComponent', () => {
  it('shows a failed Anki sync with an OK button', () => {
    TestBed.configureTestingModule({
      imports: [ExportsComponent],
      providers: [provideRouter([]), {provide: ExportService, useValue: {syncAnki: () => throwError(() => new Error('x'))}}]
    });
    const open = vi.spyOn(TestBed.inject(MatSnackBar), 'open').mockReturnValue(undefined as never);

    TestBed.createComponent(ExportsComponent).componentInstance.syncAnki();

    expect(open).toHaveBeenCalledWith('Synchronisierung fehlgeschlagen', 'OK', {duration: 3000});
  });
});
