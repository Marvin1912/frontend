import {TestBed} from '@angular/core/testing';
import {provideHttpClient, withXhr} from '@angular/common/http';
import {HttpTestingController, provideHttpClientTesting} from '@angular/common/http/testing';
import {provideRouter} from '@angular/router';
import {registerLocaleData} from '@angular/common';
import localeDe from '@angular/common/locales/de';

import {ReceiptListComponent} from './receipt-list.component';
import {environment} from '../../../../environments/environment';

registerLocaleData(localeDe);

describe('ReceiptListComponent', () => {
  it('shows an error with a reload button when the receipts cannot be loaded', () => {
    TestBed.configureTestingModule({
      imports: [ReceiptListComponent],
      providers: [provideHttpClient(withXhr()), provideHttpClientTesting(), provideRouter([])]
    });
    const http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(ReceiptListComponent);
    const url = `${environment.apiUrl}/receipts`;
    const el: HTMLElement = fixture.nativeElement;

    http.expectOne(url).flush('x', {status: 500, statusText: 'Error'});
    fixture.detectChanges();
    expect(el.textContent).not.toContain('Lade Bons');
    expect(el.textContent).not.toContain('Noch keine Bons');
    const alert = el.querySelector('[role=alert]')!;
    expect(alert.textContent).toContain('konnten nicht geladen werden');

    alert.querySelector('button')!.click();
    http.expectOne(url).flush([{id: 'a', receiptDate: '2026-12-01', creationDate: '2026-12-01', totalAmount: 3, supermarket: null}]);
    fixture.detectChanges();
    expect(el.querySelector('[role=alert]')).toBeNull();
    expect(el.textContent).toContain('01.12.2026');
  });
});
