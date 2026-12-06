import {ComponentFixture, TestBed} from '@angular/core/testing';
import {of, Subject, throwError} from 'rxjs';

import {AddWordComponent} from './add-word.component';
import {VocabularyService} from '../../services/vocabulary.service';
import {WordSuggestion} from '../../model/WordSuggestion';

describe('AddWordComponent autocomplete', () => {
  let component: AddWordComponent;
  let fixture: ComponentFixture<AddWordComponent>;
  let service: VocabularyService;

  beforeEach(async () => {
    vi.useFakeTimers();
    await TestBed.configureTestingModule({imports: [AddWordComponent]}).compileComponents();
    fixture = TestBed.createComponent(AddWordComponent);
    component = fixture.componentInstance;
    service = (component as any).vocabularyService as VocabularyService;
    fixture.detectChanges();
  });

  afterEach(() => vi.useRealTimers());

  const house: WordSuggestion = {word: 'house', partsOfSpeech: ['noun', 'verb']};

  it('requests once per typing pause (debounce 150ms)', () => {
    const spy = vi.spyOn(service, 'getSuggestions').mockReturnValue(of([house]));

    component.searchControl.setValue('ho');
    vi.advanceTimersByTime(100);
    component.searchControl.setValue('hou');
    vi.advanceTimersByTime(100);
    expect(spy).not.toHaveBeenCalled();
    vi.advanceTimersByTime(60);

    expect(spy).toHaveBeenCalledTimes(1);
    expect(spy).toHaveBeenCalledWith('hou');
    expect(component.suggestions()).toEqual([house]);
  });

  it('does not request below 2 characters and clears the list', () => {
    const spy = vi.spyOn(service, 'getSuggestions').mockReturnValue(of([house]));
    component.searchControl.setValue('ho');
    vi.advanceTimersByTime(200);
    expect(component.suggestions().length).toBe(1);

    component.searchControl.setValue(' h ');
    vi.advanceTimersByTime(200);

    expect(spy).toHaveBeenCalledTimes(1);
    expect(component.suggestions()).toEqual([]);
  });

  it('trims and skips identical consecutive prefixes', () => {
    const spy = vi.spyOn(service, 'getSuggestions').mockReturnValue(of([house]));
    component.searchControl.setValue('ho');
    vi.advanceTimersByTime(200);
    component.searchControl.setValue('ho ');
    vi.advanceTimersByTime(200);

    expect(spy).toHaveBeenCalledTimes(1);
    expect(spy).toHaveBeenCalledWith('ho');
  });

  it('cancels outdated requests (switchMap)', () => {
    const first = new Subject<WordSuggestion[]>();
    const second = new Subject<WordSuggestion[]>();
    vi.spyOn(service, 'getSuggestions').mockReturnValueOnce(first).mockReturnValueOnce(second);

    component.searchControl.setValue('ho');
    vi.advanceTimersByTime(200);
    component.searchControl.setValue('hou');
    vi.advanceTimersByTime(200);

    expect(first.observed).toBe(false);
    second.next([house]);
    first.next([{word: 'hot', partsOfSpeech: ['adj']}]);
    expect(component.suggestions()).toEqual([house]);
  });

  it('falls back to an empty list on errors without a snackbar', () => {
    const snack = vi.spyOn((component as any).snackBar, 'open');
    vi.spyOn(service, 'getSuggestions').mockReturnValue(throwError(() => new Error('boom')));

    component.searchControl.setValue('ho');
    vi.advanceTimersByTime(200);

    expect(component.suggestions()).toEqual([]);
    expect(snack).not.toHaveBeenCalled();
  });

  it('keeps working after an error', () => {
    const spy = vi.spyOn(service, 'getSuggestions')
      .mockReturnValueOnce(throwError(() => new Error('boom')))
      .mockReturnValueOnce(of([house]));
    component.searchControl.setValue('ho');
    vi.advanceTimersByTime(200);
    component.searchControl.setValue('hou');
    vi.advanceTimersByTime(200);

    expect(spy).toHaveBeenCalledTimes(2);
    expect(component.suggestions()).toEqual([house]);
  });

  it('selecting a suggestion looks the word up exactly once', () => {
    const lookup = vi.spyOn(component, 'getWord').mockImplementation(() => {});

    component.onSuggestionSelected({option: {value: 'house'}} as any);
    component.onSearchEnter(); // keyup.enter of the same keystroke

    expect(component.searchControl.value).toBe('house');
    expect(lookup).toHaveBeenCalledTimes(1);
    expect(lookup).toHaveBeenCalledWith('house');
  });

  it('Enter without a selected suggestion looks up the typed text', () => {
    const lookup = vi.spyOn(component, 'getWord').mockImplementation(() => {});
    component.searchControl.setValue('hou');

    component.onSearchEnter();

    expect(lookup).toHaveBeenCalledWith('hou');
  });

  it('Enter works again after typing following a selection', () => {
    const lookup = vi.spyOn(component, 'getWord').mockImplementation(() => {});
    component.onSuggestionSelected({option: {value: 'house'}} as any);
    component.searchControl.setValue('hous');
    component.onSearchInput(); // DOM input event
    component.onSearchEnter();

    expect(lookup).toHaveBeenLastCalledWith('hous');
    expect(lookup).toHaveBeenCalledTimes(2);
  });

  it('renders the options with a part-of-speech badge', async () => {
    vi.spyOn(service, 'getSuggestions').mockReturnValue(of([house]));
    const input: HTMLInputElement = fixture.nativeElement.querySelector('#word-search');
    input.focus();
    input.value = 'hou';
    input.dispatchEvent(new Event('input'));
    vi.advanceTimersByTime(200);
    fixture.detectChanges();

    const options = document.querySelectorAll('mat-option');
    expect(options.length).toBe(1);
    const badges = Array.from(options[0].querySelectorAll('.ui-badge')).map(b => b.textContent?.trim());
    expect(badges).toEqual(['noun', 'verb']);
  });
});
