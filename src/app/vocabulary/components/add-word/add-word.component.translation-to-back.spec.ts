import {ComponentFixture, TestBed} from '@angular/core/testing';
import {of} from 'rxjs';

import {AddWordComponent} from './add-word.component';
import {VocabularyService} from '../../services/vocabulary.service';

describe('AddWordComponent translation to back', () => {
  let component: AddWordComponent;
  let fixture: ComponentFixture<AddWordComponent>;
  let service: VocabularyService;

  const BUTTON_SELECTOR = 'button.apply-translation';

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

  it('fills back automatically when back is empty', () => {
    translate('einreichen');

    const back = component.wordForm.get('back')!;
    expect(back.value).toBe('einreichen');
    expect(back.dirty).toBe(true);
    expect(back.touched).toBe(true);
    expect(component.back).toBe('einreichen');
    expect(button()).toBeNull();
  });

  it('fills back automatically when back is only whitespace', () => {
    component.wordForm.get('back')!.setValue('   ');

    translate('einreichen');

    expect(component.wordForm.get('back')!.value).toBe('einreichen');
  });

  it('does not overwrite a filled back and offers a button', () => {
    component.wordForm.get('back')!.setValue('ablegen');

    translate('einreichen');

    expect(component.wordForm.get('back')!.value).toBe('ablegen');
    const btn = button();
    expect(btn).not.toBeNull();
    expect(btn!.getAttribute('aria-label')).toBeTruthy();
  });

  it('overwrites back when the button is clicked and hides it afterwards', () => {
    component.wordForm.get('back')!.setValue('ablegen');
    translate('einreichen');

    button()!.click();
    fixture.detectChanges();

    expect(component.wordForm.get('back')!.value).toBe('einreichen');
    expect(component.back).toBe('einreichen');
    expect(button()).toBeNull();
  });

  it('hides the button when back equals the translation', () => {
    component.wordForm.get('back')!.setValue('einreichen');

    translate('einreichen');

    expect(button()).toBeNull();
  });

  it('does not touch back when no translation is returned', () => {
    component.wordForm.get('back')!.setValue('ablegen');
    vi.spyOn(service, 'getTranslation').mockReturnValue(of([]));
    component.wordFormTranslation.patchValue({word: 'file', context: 'ctx'});

    component.onSubmitTranslation();
    fixture.detectChanges();

    expect(component.wordForm.get('back')!.value).toBe('ablegen');
    expect(button()).toBeNull();
  });
});
