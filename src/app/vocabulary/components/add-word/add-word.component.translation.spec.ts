import {ComponentFixture, TestBed} from '@angular/core/testing';
import {of} from 'rxjs';

import {AddWordComponent} from './add-word.component';
import {VocabularyService} from '../../services/vocabulary.service';

describe('AddWordComponent translation', () => {
  let component: AddWordComponent;
  let fixture: ComponentFixture<AddWordComponent>;
  let service: VocabularyService;

  beforeEach(async () => {
    await TestBed.configureTestingModule({imports: [AddWordComponent]}).compileComponents();
    fixture = TestBed.createComponent(AddWordComponent);
    component = fixture.componentInstance;
    service = (component as any).vocabularyService as VocabularyService;
    fixture.detectChanges();
  });

  it('passes the selected part of speech to getTranslation', () => {
    const spy = vi.spyOn(service, 'getTranslation').mockReturnValue(of([{text: 'einreichen'}]));
    component.partOfSpeech = 'verb';
    component.wordFormTranslation.patchValue({word: 'file', context: 'To submit a formal document.'});

    component.onSubmitTranslation();

    expect(spy).toHaveBeenCalledWith('file', 'To submit a formal document.', 'verb');
  });
});
