import {ComponentFixture, TestBed} from '@angular/core/testing';
import {of, Subject, throwError} from 'rxjs';

import {AddWordComponent} from './add-word.component';
import {VocabularyService} from '../../services/vocabulary.service';

describe('AddWordComponent after saving', () => {
  let component: AddWordComponent;
  let fixture: ComponentFixture<AddWordComponent>;
  let service: VocabularyService;

  beforeEach(() => {
    TestBed.configureTestingModule({imports: [AddWordComponent]});
    fixture = TestBed.createComponent(AddWordComponent);
    component = fixture.componentInstance;
    service = (component as any).vocabularyService as VocabularyService;
    document.body.appendChild(fixture.nativeElement);
    vi.spyOn(service, 'getSuggestions').mockReturnValue(of([]));
    vi.spyOn(service, 'getWord').mockReturnValue(of([]));
    fillIn('file');
  });

  afterEach(() => fixture.nativeElement.remove());

  function fillIn(word: string): void {
    component.searchControl.setValue(word);
    component.getWord(word);
    component.partOfSpeech = 'adjective';
    component.wordForm.setValue({deck: 3, front: word, back: 'Datei', description: 'A record.'});
    fixture.detectChanges();
  }

  it('clears the form, keeps the deck and focuses the search', () => {
    const post = vi.spyOn(service, 'postFlashcard').mockReturnValue(of({} as any));

    component.onSubmit();
    fixture.detectChanges();
    component.onSubmit();

    expect(post).toHaveBeenCalledTimes(1);
    expect(fixture.nativeElement.querySelector('.save-word-section')).toBeNull();
    expect(component.word).toBe('');
    expect(component.wordForm.value.deck).toBe(3);
    expect(document.activeElement?.id).toBe('word-search');
  });

  it('does not carry the old values over to the next word', () => {
    vi.spyOn(service, 'postFlashcard').mockReturnValue(of({} as any));
    component.onSubmit();

    component.getWord('small');
    component.selectPartOfSpeech('adjective');

    expect(component.wordForm.value).toEqual({deck: 3, front: 'small', back: '', description: ''});
  });

  it('keeps the form when saving fails', () => {
    vi.spyOn(service, 'postFlashcard').mockReturnValue(throwError(() => ({error: {message: 'x'}})));
    component.onSubmit();
    expect(component.wordForm.value.back).toBe('Datei');
  });

  it('keeps a word that was looked up while saving', () => {
    const response = new Subject<any>();
    vi.spyOn(service, 'postFlashcard').mockReturnValue(response);
    component.onSubmit();
    fillIn('small');
    response.next({});
    expect(component.wordToShow).toBe('small');
    expect(component.wordForm.value.front).toBe('small');
  });

  it('keeps the form after updating an existing card', () => {
    vi.spyOn(service, 'updateFlashcard').mockReturnValue(of({} as any));
    component.update.set(true);
    component.onSubmit();
    expect(component.wordForm.value.back).toBe('Datei');
  });
});
