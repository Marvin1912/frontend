import {TestBed} from '@angular/core/testing';
import {provideHttpClient} from '@angular/common/http';
import {HttpTestingController, provideHttpClientTesting} from '@angular/common/http/testing';

import {VocabularyService} from './vocabulary.service';

describe('VocabularyService.getTranslation', () => {
  let service: VocabularyService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({providers: [provideHttpClient(), provideHttpClientTesting()]});
    service = TestBed.inject(VocabularyService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('sends partOfSpeech as query param when set', () => {
    service.getTranslation('file', 'To submit.', 'verb').subscribe();

    const req = httpMock.expectOne(r => r.url.endsWith('/vocabulary/flashcards/translations'));
    expect(req.request.params.get('word')).toBe('file');
    expect(req.request.params.get('context')).toBe('To submit.');
    expect(req.request.params.get('partOfSpeech')).toBe('verb');
    req.flush([]);
  });

  it('omits partOfSpeech when not set', () => {
    service.getTranslation('file', 'ctx').subscribe();

    const req = httpMock.expectOne(r => r.url.endsWith('/vocabulary/flashcards/translations'));
    expect(req.request.params.has('partOfSpeech')).toBe(false);
    req.flush([]);
  });

  it('encodes newlines, commas and ampersands in the context', () => {
    const context = 'line one, with comma\nline two & more';
    service.getTranslation('bat', context).subscribe();

    const req = httpMock.expectOne(r => r.url.endsWith('/vocabulary/flashcards/translations'));
    expect(req.request.params.get('context')).toBe(context);
    expect(req.request.urlWithParams).toContain('context=line%20one,%20with%20comma%0Aline%20two%20%26%20more');
    req.flush([]);
  });
});
