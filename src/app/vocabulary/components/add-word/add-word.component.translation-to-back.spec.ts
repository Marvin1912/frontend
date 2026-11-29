import {ComponentFixture, TestBed} from '@angular/core/testing';
import {of} from 'rxjs';

import {AddWordComponent} from './add-word.component';
import {VocabularyService} from '../../services/vocabulary.service';

describe('AddWordComponent translation to back', () => {
  let component: AddWordComponent;
  let fixture: ComponentFixture<AddWordComponent>;
  let service: VocabularyService;

  const BUTTON_SELECTOR = 'button.copy-translation';

  function translate(text: string): void {
    vi.spyOn(service, 'getTranslation').mockReturnValue(of([{text}]));
    component.wordFormTranslation.patchValue({word: 'file', context: 'To submit a formal document.'});
    component.onSubmitTranslation();
    fixture.detectChanges();
  }

  function button(): HTMLButtonElement | null {
    return fixture.nativeElement.querySelector(BUTTON_SELECTOR);
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({imports: [AddWordComponent]}).compileComponents();
    fixture = TestBed.createComponent(AddWordComponent);
    component = fixture.componentInstance;
    component.wordToShow = 'file';
    service = (component as any).vocabularyService as VocabularyService;
    fixture.detectChanges();
  });

  it('does not fill back automatically when back is empty', () => {
    translate('einreichen');

    const back = component.wordForm.get('back')!;
    expect(back.value).toBeFalsy();
    expect(back.dirty).toBe(false);
    expect(component.back).not.toBe('einreichen');
    expect(button()).not.toBeNull();
  });

  it('does not change a filled back after translation', () => {
    component.wordForm.get('back')!.setValue('ablegen');

    translate('einreichen');

    expect(component.wordForm.get('back')!.value).toBe('ablegen');
  });

  it('renders the copy button to the right of the translation result', () => {
    translate('einreichen');

    const btn = button()!;
    const result: HTMLElement = fixture.nativeElement.querySelector('.translation-result');
    expect(btn.getAttribute('type')).toBe('button');
    expect(btn.getAttribute('aria-label')).toBe('Übersetzung ins Back-Feld übernehmen');
    expect(btn.getAttribute('title')).toBe('Übersetzung ins Back-Feld übernehmen');
    expect(btn.querySelector('mat-icon')!.textContent!.trim()).toBe('content_copy');
    expect(btn.parentElement).toBe(result.parentElement);
    expect(result.nextElementSibling).toBe(btn);
  });

  it('copies the translation into back on click and overwrites existing content', () => {
    component.wordForm.get('back')!.setValue('ablegen');
    translate('einreichen');

    button()!.click();
    fixture.detectChanges();

    const back = component.wordForm.get('back')!;
    expect(back.value).toBe('einreichen');
    expect(back.dirty).toBe(true);
    expect(back.touched).toBe(true);
    expect(component.back).toBe('einreichen');
    expect(button()).not.toBeNull();
  });

  it('shows the button even when back equals the translation', () => {
    component.wordForm.get('back')!.setValue('einreichen');

    translate('einreichen');

    expect(button()).not.toBeNull();
  });

  it('does not touch back and shows no button when no translation is returned', () => {
    component.wordForm.get('back')!.setValue('ablegen');
    vi.spyOn(service, 'getTranslation').mockReturnValue(of([]));
    component.wordFormTranslation.patchValue({word: 'file', context: 'ctx'});

    component.onSubmitTranslation();
    fixture.detectChanges();

    expect(component.wordForm.get('back')!.value).toBe('ablegen');
    expect(button()).toBeNull();
  });
});
