import type { ApplicationSettings, Deck, Flashcard, StudySession } from '../../domain/entities';

export interface DeckRepository {
  findAllDecks(): Deck[];
  saveDeck(deck: Deck): void;
  deleteDeck(id: string): void;
}

export interface FlashcardRepository {
  findAllFlashcards(): Flashcard[];
  saveFlashcard(flashcard: Flashcard): void;
  deleteFlashcard(id: string): void;
}

export interface StudySessionRepository {
  findAllStudySessions(): StudySession[];
  saveStudySession(session: StudySession): void;
  deleteStudySession(id: string): void;
}

export interface SettingsRepository {
  findSettings(): ApplicationSettings;
  saveSettings(settings: ApplicationSettings): void;
}

export interface AppRepositories {
  decks: DeckRepository;
  flashcards: FlashcardRepository;
  studySessions: StudySessionRepository;
  settings: SettingsRepository;
}
