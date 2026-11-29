import {TestBed} from '@angular/core/testing';
import {provideHttpClient} from '@angular/common/http';
import {HttpTestingController, provideHttpClientTesting} from '@angular/common/http/testing';

import {VocabularyService} from './vocabulary.service';
import {WordNotFoundError} from '../model/dictionary-error.model';

describe('VocabularyService.getWord', () => {
  let service: VocabularyService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({providers: [provideHttpClient(), provideHttpClientTesting()]});
    service = TestBed.inject(VocabularyService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('sends the word as query param so slashes survive', () => {
    service.getWord('to dodge sb./sth.').subscribe();

    const req = httpMock.expectOne(r => r.url.endsWith('/vocabulary/words'));
    expect(req.request.params.get('word')).toBe('to dodge sb./sth.');
    expect(req.request.urlWithParams).not.toContain('/words/');
    req.flush([]);
  });

  it('still maps 404 to WordNotFoundError', () => {
    let error: unknown;
    service.getWord('zzzz').subscribe({error: e => error = e});

    httpMock.expectOne(r => r.url.endsWith('/vocabulary/words')).flush({}, {status: 404, statusText: 'Not Found'});
    expect(error).toBeInstanceOf(WordNotFoundError);
  });
});
