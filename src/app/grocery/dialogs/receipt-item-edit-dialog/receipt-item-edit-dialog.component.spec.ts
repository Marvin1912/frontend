import {TestBed} from '@angular/core/testing';
import {MAT_DIALOG_DATA, MatDialogRef} from '@angular/material/dialog';
import {registerLocaleData} from '@angular/common';
import localeDe from '@angular/common/locales/de';

import {ReceiptItemEditDialogComponent} from './receipt-item-edit-dialog.component';

registerLocaleData(localeDe);

describe('ReceiptItemEditDialogComponent', () => {
  const close = vi.fn();

  function setup() {
    close.mockClear();
    TestBed.configureTestingModule({
      imports: [ReceiptItemEditDialogComponent],
      providers: [
        {provide: MatDialogRef, useValue: {close}},
        {provide: MAT_DIALOG_DATA, useValue: {id: '1', name: 'Rabatt', quantity: 1, singlePrice: -0.5, price: -0.5}}
      ]
    });
    const fixture = TestBed.createComponent(ReceiptItemEditDialogComponent);
    fixture.detectChanges();
    return fixture.componentInstance;
  }

  it('saves a discount line with a negative price', () => {
    const component = setup();
    component.form.patchValue({name: 'Preisvorteil', quantity: 2, singlePrice: -0.5});
    component.save();
    expect(close).toHaveBeenCalledWith(expect.objectContaining({name: 'Preisvorteil', quantity: 2, singlePrice: -0.5}));
  });

  it.each([1, 3, 0.532, 1.5])('accepts the quantity %s', quantity => {
    const component = setup();
    component.form.patchValue({name: 'Milch', quantity, singlePrice: 1});
    expect(component.form.valid).toBe(true);
  });

  it.each([0, -1, 0.0004, 1.2345])('rejects the quantity %s', quantity => {
    const component = setup();
    component.form.patchValue({name: 'Milch', quantity, singlePrice: 1});
    component.save();
    expect(component.form.get('quantity')!.invalid).toBe(true);
    expect(close).not.toHaveBeenCalled();
  });
});
