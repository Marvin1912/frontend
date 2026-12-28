import {ComponentFixture, TestBed} from '@angular/core/testing';
import {NgZone} from '@angular/core';
import {registerLocaleData} from '@angular/common';
import localeDe from '@angular/common/locales/de';
import {HttpTestingController} from '@angular/common/http/testing';
import {Observable, of, throwError} from 'rxjs';
import {MatDialog} from '@angular/material/dialog';
import {Router} from '@angular/router';

import {ReceiptUploadComponent} from './receipt-upload.component';
import {ReceiptService} from '../../services/receipt.service';
import {environment} from '../../../../environments/environment';

registerLocaleData(localeDe);

declare const Zone: {root: {run<T>(fn: () => T): T}};

describe('ReceiptUploadComponent', () => {
  let component: ReceiptUploadComponent;
  let fixture: ComponentFixture<ReceiptUploadComponent>;
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    // jsdom has no camera; keep getUserMedia pending so the capture step stays untouched.
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: {getUserMedia: () => new Promise(() => undefined)}
    });
    await TestBed.configureTestingModule({imports: [ReceiptUploadComponent]}).compileComponents();
    httpMock = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(ReceiptUploadComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    httpMock.verify();
  });

  it('runs the upload of a camera capture inside the Angular zone', () => {
    // Native canvas.toBlob is not patched by zone.js, so its callback fires in the root zone.
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext')
      .mockReturnValue({drawImage: vi.fn()} as unknown as CanvasRenderingContext2D);
    vi.spyOn(HTMLCanvasElement.prototype, 'toBlob')
      .mockImplementation(cb => Zone.root.run(() => cb(new Blob(['x'], {type: 'image/jpeg'}))));
    (component as unknown as {video: Partial<HTMLVideoElement>}).video = {videoWidth: 10, videoHeight: 10};

    let uploadedInZone: boolean | undefined;
    vi.spyOn(TestBed.inject(ReceiptService), 'uploadReceipt').mockImplementation(() => {
      uploadedInZone = NgZone.isInAngularZone();
      return new Observable();
    });

    component.capture();

    expect(uploadedInZone).toBe(true);
    expect(component.step).toBe('processing');
  });

  it('shows the review step once the receipt items are loaded', () => {
    vi.spyOn(TestBed.inject(ReceiptService), 'uploadReceipt').mockReturnValue(
      new Observable(sub => {
        sub.next({headers: {get: () => '/receipts/abc'}} as never);
        sub.complete();
      })
    );
    const input = document.createElement('input');
    Object.defineProperty(input, 'files', {value: [new File(['x'], 'bon.jpg')]});

    component.onGallerySelected({target: input} as unknown as Event);
    httpMock.expectOne(`${environment.apiUrl}/receipts/abc/items`)
      .flush([{id: '1', name: 'Milch', singlePrice: 1.19, quantity: 1, price: 1.19}]);
    httpMock.expectOne(`${environment.apiUrl}/receipts`).flush([
      {id: 'abc', receiptDate: '2026-08-21', totalAmount: 1.19, creationDate: '2026-11-01T11:47:48', supermarket: null}
    ]);
    fixture.detectChanges();

    expect(component.step).toBe('review');
    expect(fixture.nativeElement.textContent).toContain('Positionen');
    const dateInput: HTMLInputElement = fixture.nativeElement.querySelector('input[type=date]');
    expect(dateInput.value).toBe('2026-08-21');
  });

  it('saves a corrected receipt date', () => {
    component.receiptId = 'abc';
    component.receiptDate = '2020-11-08';

    component.saveReceiptDate('2026-08-21');

    const req = httpMock.expectOne(`${environment.apiUrl}/receipts/abc/date`);
    expect(req.request.method).toBe('PATCH');
    expect(req.request.body).toEqual({receiptDate: '2026-08-21'});
    req.flush({});
    expect(component.receiptDate).toBe('2026-08-21');
  });

  it('discards the scanned receipt after confirmation', () => {
    vi.spyOn(TestBed.inject(MatDialog), 'open').mockReturnValue({afterClosed: () => of('confirmed')} as never);
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    component.step = 'review';
    component.receiptId = 'abc';

    component.onDiscard();

    const req = httpMock.expectOne(`${environment.apiUrl}/receipts/abc`);
    expect(req.request.method).toBe('DELETE');
    req.flush(null);
    expect(navigate).toHaveBeenCalledWith(['/grocery']);
  });

  it('does not finish the review without a receipt date', () => {
    component.step = 'review';
    component.receiptId = 'abc';
    component.receiptDate = '';

    component.onSave();

    expect(component.step).toBe('review');
  });

  it('loads the saved receipt again instead of asking for a new scan when only loading failed', () => {
    const upload = vi.spyOn(TestBed.inject(ReceiptService), 'uploadReceipt')
      .mockReturnValue(of({headers: {get: () => '/receipts/abc'}} as any));
    const input = document.createElement('input');
    Object.defineProperty(input, 'files', {value: [new File(['x'], 'bon.jpg')]});
    const itemsUrl = `${environment.apiUrl}/receipts/abc/items`;
    const receiptsUrl = `${environment.apiUrl}/receipts`;

    component.onGallerySelected({target: input} as unknown as Event);
    httpMock.expectOne(receiptsUrl);
    httpMock.expectOne(itemsUrl).flush('x', {status: 500, statusText: 'Error'});
    fixture.detectChanges();

    const alert: HTMLElement = fixture.nativeElement.querySelector('[role=alert]');
    expect(alert.textContent).toContain('Der Bon ist gespeichert');
    alert.querySelector('button')!.click();
    httpMock.expectOne(itemsUrl).flush([]);
    httpMock.expectOne(receiptsUrl).flush([{id: 'abc', receiptDate: '2026-08-21'}]);

    expect(component.step).toBe('review');
    expect(upload).toHaveBeenCalledTimes(1);
  });

  it('asks for a new scan when the upload itself failed', () => {
    vi.spyOn(TestBed.inject(ReceiptService), 'uploadReceipt').mockReturnValue(throwError(() => new Error('x')));
    const input = document.createElement('input');
    Object.defineProperty(input, 'files', {value: [new File(['x'], 'bon.jpg')]});

    component.onGallerySelected({target: input} as unknown as Event);

    expect(component.step).toBe('capture');
    expect(component.cameraError).toContain('erneut versuchen');
  });

  it.each([0, 1.2345, null])('does not save the quantity %s during the review', quantity => {
    component.receiptId = 'abc';
    component.saveItem({id: '1', name: 'Milch', singlePrice: 1, quantity, price: 1} as never);
    httpMock.expectNone(`${environment.apiUrl}/receipts/abc/items/1`);
  });
});
