import {TestBed} from '@angular/core/testing';
import {provideHttpClient} from '@angular/common/http';
import {HttpTestingController, provideHttpClientTesting} from '@angular/common/http/testing';

import {VocabularyService} from './vocabulary.service';

describe('VocabularyService.getSuggestions', () => {
  let service: VocabularyService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({providers: [provideHttpClient(), provideHttpClientTesting()]});
    service = TestBed.inject(VocabularyService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('sends prefix and limit as query params and returns the suggestions', () => {
    let result: unknown;
    service.getSuggestions('hou').subscribe(r => (result = r));

    const req = httpMock.expectOne(r => r.url.endsWith('/vocabulary/words/suggestions'));
    expect(req.request.method).toBe('GET');
    expect(req.request.params.get('prefix')).toBe('hou');
    expect(req.request.params.get('limit')).toBe('10');
    req.flush([{word: 'house', partsOfSpeech: ['noun', 'verb']}]);

    expect(result).toEqual([{word: 'house', partsOfSpeech: ['noun', 'verb']}]);
  });

  it('encodes special characters in the prefix', () => {
    service.getSuggestions('a/b c').subscribe();

    const req = httpMock.expectOne(r => r.url.endsWith('/vocabulary/words/suggestions'));
    expect(req.request.params.get('prefix')).toBe('a/b c');
    req.flush([]);
  });
});
