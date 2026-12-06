import {Definition} from './Definition';
import {DictionaryTranslation} from './DictionaryTranslation';

export interface Meaning {
  partOfSpeech: string;
  definitions: Definition[];
  synonyms: string[];
  antonyms: string[];
  /** Fehlt, solange das Backend das Feld noch nicht liefert. */
  translations?: DictionaryTranslation[];
}
