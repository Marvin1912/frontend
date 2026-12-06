import {License} from './License';
import {Meaning} from './Meaning';
import {Phonetic} from './Phonetic';

export interface DictionaryEntry {
  word: string;
  phonetic: string | null;
  article?: 'a' | 'an' | null;
  phonetics: Phonetic[];
  meanings: Meaning[];
  license: License;
  sourceUrls: string[];
}
