import type { LeitnerBox, StudyMode, StudySessionStatus } from '../types';

export interface StudySessionAnswer {
  cardId: string;
  known: boolean;
  answeredAt: Date;
  previousBox: LeitnerBox;
  newBox: LeitnerBox;
}

export interface StudySession {
  id: string;
  deckId: string;
  status: StudySessionStatus;
  mode: StudyMode;
  startedAt: Date;
  completedAt: Date | null;
  answers: StudySessionAnswer[];
  cardIds: string[];
  correctCount: number;
  incorrectCount: number;
  durationSeconds: number;
}
