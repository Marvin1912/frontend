import {AbstractControl, ValidationErrors} from '@angular/forms';

const MAX_QUANTITY = 9_999_999.999;

export const QUANTITY_ERROR = 'Größer als 0, höchstens 3 Nachkommastellen';

/** Same rule as the backend: positive, up to 7 integer digits and 3 decimals (weight in kg). */
export function isValidQuantity(value: unknown): boolean {
  if (value === null || value === undefined || value === '') return false;
  const quantity = Number(value);
  return quantity > 0 && quantity <= MAX_QUANTITY && Number(quantity.toFixed(3)) === quantity;
}

export function quantityValidator(control: AbstractControl): ValidationErrors | null {
  return isValidQuantity(control.value) ? null : {quantity: true};
}
