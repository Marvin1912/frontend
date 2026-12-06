import {ComponentFixture, TestBed} from '@angular/core/testing';
import {of} from 'rxjs';

import {AddWordComponent} from './add-word.component';
import {VocabularyService} from '../../services/vocabulary.service';
import {DictionaryEntry} from '../../model/DictionaryEntry';

const NO_TRANSLATION_HINT = 'Keine Übersetzung im Wörterbuch gefunden. Wähle Kontext aus den Definitionen und frage DeepL.';

function entry(meanings: any[]): DictionaryEntry {
  return {
    word: 'house', phonetic: null, phonetics: [], meanings,
    license: {name: 'x', url: 'y'}, sourceUrls: []
  } as unknown as DictionaryEntry;
}

function meaning(partOfSpeech: string, translations?: any[]): any {
  const m: any = {partOfSpeech, definitions: [{definition: 'd'}], synonyms: [], antonyms: []};
  if (translations) {
    m.translations = translations;
  }
  return m;
}

describe('AddWordComponent dictionary translations', () => {
  let component: AddWordComponent;
  let fixture: ComponentFixture<AddWordComponent>;
  let service: VocabularyService;

  const root = (): HTMLElement => fixture.nativeElement;
  const block = (): HTMLElement | null => root().querySelector('.dictionary-translations');
  const chips = (): HTMLButtonElement[] => Array.from(root().querySelectorAll('button.dictionary-translation'));
  const chip = (word: string): HTMLButtonElement => chips().find(c => c.textContent!.includes(word))!;
  const hint = (): HTMLElement | null => root().querySelector('.dictionary-translations-empty');
  const heads = (): string[] => Array.from(root().querySelectorAll('.dictionary-translations-group-title')).map(e => e.textContent!.trim());
  const back = (): string | null => component.wordForm.get('back')!.value;

  function load(entries: DictionaryEntry[], partOfSpeech = ''): void {
    component.wordToShow = 'house';
    component.wordEntries.set(entries);
    component.partOfSpeech = partOfSpeech;
    fixture.detectChanges();
  }

  const houseEntries = (): DictionaryEntry[] => [entry([
    meaning('Noun', [
      {word: 'Haus', senseHint: 'human abode', tags: ['neuter']},
      {word: 'Heim', senseHint: 'human abode', tags: ['neuter']},
      {word: 'Gebäude', senseHint: 'building', tags: ['neuter']},
      {word: 'Dynastie', senseHint: null, tags: ['feminine']}
    ]),
    meaning('Verb', [{word: 'unterbringen', senseHint: null, tags: []}])
  ])];

  beforeEach(async () => {
    await TestBed.configureTestingModule({imports: [AddWordComponent]}).compileComponents();
    fixture = TestBed.createComponent(AddWordComponent);
    component = fixture.componentInstance;
    service = (component as any).vocabularyService as VocabularyService;
    fixture.detectChanges();
  });

  it('shows only translations of the selected part of speech', () => {
    load(houseEntries(), 'Noun');

    expect(chips().map(c => c.textContent)).toEqual(expect.arrayContaining([expect.stringContaining('Haus')]));
    expect(chip('unterbringen')).toBeUndefined();
    expect(hint()).toBeNull();
  });

  it('shows all parts of speech when none is selected', () => {
    load(houseEntries(), '');

    expect(chip('Haus')).toBeDefined();
    expect(chip('unterbringen')).toBeDefined();
  });

  it('groups by senseHint and shows genus as m/f/n', () => {
    load(houseEntries(), 'Noun');

    expect(heads()).toEqual(['human abode', 'building']);
    const abode = root().querySelector('.dictionary-translations-group')!;
    expect(abode.querySelectorAll('button.dictionary-translation').length).toBe(2);
    expect(chip('Haus').querySelector('.dictionary-translation-genus')!.textContent!.trim()).toBe('n');
    expect(chip('Dynastie').querySelector('.dictionary-translation-genus')!.textContent!.trim()).toBe('f');
    expect(chip('unterbringen')).toBeUndefined();
  });

  it('renders the block above the DeepL form', () => {
    load(houseEntries(), 'Noun');

    const form = root().querySelector('form[class~="word-form"]')!;
    const translationForm = root().querySelector('.translation-section form')!;
    expect(block()!.compareDocumentPosition(translationForm) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(form).not.toBeNull();
  });

  it('sets, appends and removes translations on the back', () => {
    load(houseEntries(), 'Noun');

    chip('Haus').click();
    fixture.detectChanges();
    expect(back()).toBe('Haus');
    expect(component.back).toBe('Haus');
    expect(chip('Haus').getAttribute('aria-pressed')).toBe('true');
    expect(chip('Heim').getAttribute('aria-pressed')).toBe('false');
    expect(chip('Haus').classList).toContain('ui-btn--amber');

    chip('Heim').click();
    fixture.detectChanges();
    expect(back()).toBe('Haus, Heim');

    chip('Haus').click();
    fixture.detectChanges();
    expect(back()).toBe('Heim');
    expect(chip('Haus').getAttribute('aria-pressed')).toBe('false');

    chip('Heim').click();
    fixture.detectChanges();
    expect(back()).toBe('');
  });

  it('appends to an existing back', () => {
    load(houseEntries(), 'Noun');
    component.wordForm.get('back')!.setValue('Zuhause');

    chip('Haus').click();

    expect(back()).toBe('Zuhause, Haus');
  });

  it('shows the hint when the selected part of speech has no translation', () => {
    load(houseEntries(), 'Verb');
    expect(hint()).toBeNull();

    load([entry([meaning('Noun', [{word: 'Haus', senseHint: null, tags: []}]), meaning('Adjective', [])])], 'Adjective');

    expect(hint()!.textContent!.trim()).toBe(NO_TRANSLATION_HINT);
    expect(hint()!.classList).toContain('ui-alert--info');
    expect(hint()!.getAttribute('role')).toBe('status');
    expect(chips().length).toBe(0);
  });

  it('treats a missing translations field as empty and shows the hint', () => {
    load([entry([meaning('Noun')])], 'Noun');

    expect(hint()!.textContent!.trim()).toBe(NO_TRANSLATION_HINT);
  });

  it('updates the display when the part of speech changes', () => {
    load(houseEntries(), '');
    component.selectPartOfSpeech('Verb');
    fixture.detectChanges();

    expect(chip('unterbringen')).toBeDefined();
    expect(chip('Haus')).toBeUndefined();
  });

  it('updates the display after a new lookup', () => {
    vi.spyOn(service, 'getWord').mockReturnValue(of([entry([meaning('Noun', [{word: 'Katze', senseHint: null, tags: ['feminine']}])])]));

    component.getWord('cat');
    fixture.detectChanges();

    expect(chip('Katze')).toBeDefined();
    expect(chip('Haus')).toBeUndefined();
  });

  it('keeps the DeepL flow available and unchanged', () => {
    load(houseEntries(), 'Noun');
    const spy = vi.spyOn(service, 'getTranslation').mockReturnValue(of([{text: 'einreichen'}]));
    component.wordFormTranslation.patchValue({word: 'house', context: 'ctx'});

    component.onSubmitTranslation();
    fixture.detectChanges();
    root().querySelector<HTMLButtonElement>('button.copy-translation')!.click();

    expect(spy).toHaveBeenCalledWith('house', 'ctx', 'Noun');
    expect(back()).toBe('einreichen');
  });
});
