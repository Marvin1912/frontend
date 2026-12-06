import {ComponentFixture, TestBed} from '@angular/core/testing';
import {of} from 'rxjs';

import {AddWordComponent} from './add-word.component';
import {VocabularyService} from '../../services/vocabulary.service';
import {DictionaryEntry} from '../../model/DictionaryEntry';

function entry(over: Partial<DictionaryEntry> = {}): DictionaryEntry {
  return {
    word: 'hour',
    phonetic: '/ˈaʊ.ɚ/',
    phonetics: [],
    meanings: [{partOfSpeech: 'noun', definitions: [{definition: 'sixty minutes'}]}] as any,
    license: {} as any,
    sourceUrls: [],
    ...over
  };
}

describe('AddWordComponent article suggestion and phonetic', () => {
  let component: AddWordComponent;
  let fixture: ComponentFixture<AddWordComponent>;
  let service: VocabularyService;
  let open: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({imports: [AddWordComponent]}).compileComponents();
    fixture = TestBed.createComponent(AddWordComponent);
    component = fixture.componentInstance;
    service = (component as any).vocabularyService as VocabularyService;
    open = vi.fn().mockReturnValue({afterClosed: () => of('an')});
    vi.spyOn((component as any).dialog, 'open').mockImplementation(open as any);
    fixture.detectChanges();
  });

  function lookup(word: string, entries: DictionaryEntry[]) {
    vi.spyOn(service, 'getWord').mockReturnValue(of(entries));
    component.getWord(word);
    fixture.detectChanges();
  }

  it('opens the dialog with the suggested article and takes the result over', () => {
    lookup('hour', [entry({article: 'an'})]);
    component.selectPartOfSpeech('noun');

    expect(open).toHaveBeenCalledTimes(1);
    expect(open.mock.calls[0][1].data).toEqual({suggestion: 'an'});
    expect(component.wordForm.get('front')?.value).toBe('an hour');
  });

  it('passes a null suggestion when the backend has no article', () => {
    lookup('hour', [entry({article: null})]);
    component.selectPartOfSpeech('noun');
    expect(open.mock.calls[0][1].data).toEqual({suggestion: null});
  });

  it('passes a null suggestion when the field is missing', () => {
    lookup('hour', [entry()]);
    component.selectPartOfSpeech('noun');
    expect(open.mock.calls[0][1].data).toEqual({suggestion: null});
  });

  it('uses the first article found among several entries', () => {
    lookup('hour', [entry({article: null}), entry({article: 'a'})]);
    component.selectPartOfSpeech('noun');
    expect(open.mock.calls[0][1].data).toEqual({suggestion: 'a'});
  });

  it('forgets the article of a previous lookup', () => {
    lookup('hour', [entry({article: 'an'})]);
    lookup('house', [entry({word: 'house', article: null})]);
    component.selectPartOfSpeech('noun');
    expect(open.mock.calls[0][1].data).toEqual({suggestion: null});
  });

  it('keeps validator behaviour unchanged', () => {
    lookup('hour', [entry({article: 'an'})]);
    component.selectPartOfSpeech('noun');
    component.wordForm.get('front')?.setValue('hour');
    expect(component.wordForm.get('front')?.hasError('articleIsMissing')).toBe(true);
    component.wordForm.get('front')?.setValue('an hour');
    expect(component.wordForm.get('front')?.hasError('articleIsMissing')).toBe(false);
  });

  it('shows the phonetic below the word', () => {
    lookup('hour', [entry()]);
    const el = fixture.nativeElement.querySelector('.phonetic');
    expect(el?.textContent?.trim()).toBe('/ˈaʊ.ɚ/');
  });

  it('shows no phonetic element when phonetic is null', () => {
    lookup('hour', [entry({phonetic: null as any})]);
    expect(fixture.nativeElement.querySelector('.phonetic')).toBeNull();
  });
});
