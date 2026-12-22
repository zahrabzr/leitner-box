import { useState, useEffect, useRef } from 'react';
import type { Flashcard, StudySession } from '../../domain/entities';
import {
  getNextUnansweredCard,
  getSessionStats,
} from '../../domain/services/session';
import { Button } from '../components/Button';
import { EmptyState } from '../components/EmptyState';
import { Nav } from '../components/Nav';
import { useAppState } from '../../app/use-app-state';

const TIMER_DURATION_MS = 15000;
const WARNING_THRESHOLD_MS = 5000;

interface StudySessionPageProps {
  deckId: string;
  deckName: string;
  onBack: () => void;
  onComplete: (session: StudySession) => void;
}

export function StudySessionPage({
  deckId,
  deckName,
  onBack,
  onComplete,
}: StudySessionPageProps) {
  const {
    state,
    startOrResumeSession,
    answerSessionCard,
    finishSession,
  } = useAppState();

  const [showAnswer, setShowAnswer] = useState(false);
  const [error, setError] = useState('');
  const [remainingMs, setRemainingMs] = useState(TIMER_DURATION_MS);

  const session = state.studySessions.find(s => s.status === 'in-progress');
  const cardsById = Object.fromEntries(
    state.flashcards.map(card => [card.id, card]),
  );

  let unansweredCards: Flashcard[] = [];
  let nearestReviewDateMs: number | null = null;

  if (session) {
    unansweredCards = session.cardIds
      .map(cardId => cardsById[cardId])
      .filter(
        (card): card is Flashcard =>
          !!card &&
          !session.answers.some(a => a.cardId === card.id),
      );
  } else {
    const deckCards = state.flashcards.filter(f => f.deckId === deckId);
    if (deckCards.length > 0) {
      nearestReviewDateMs = Math.min(
        ...deckCards.map(card => card.nextReviewDate.getTime()),
      );
    }
  }

  const currentIndex = session?.answers.length ?? 0;
  const currentCard = unansweredCards[0];
  const isComplete = session ? currentIndex >= session.cardIds.length : false;
  const isTimed = session?.mode === 'timed';

  const stats = session ? getSessionStats(session) : null;

  const deadlineRef = useRef<number | null>(null);
  const timeoutFiredRef = useRef(false);
  const currentCardRef = useRef<Flashcard | null>(null);
  const sessionRef = useRef<StudySession | null>(null);
  const testingModeRef = useRef(state.settings.testingMode);
  const onCompleteRef = useRef(onComplete);
  const cardsByIdRef = useRef<Record<string, Flashcard>>(cardsById);
  const submitAnswerRef = useRef<(cardId: string, known: boolean, timedOut: boolean) => void>(
    () => {},
  );

  useEffect(() => {
    currentCardRef.current = currentCard ?? null;
    sessionRef.current = session ?? null;
    testingModeRef.current = state.settings.testingMode;
    onCompleteRef.current = onComplete;
    cardsByIdRef.current = cardsById;
    submitAnswerRef.current = submitAnswer;
  });

  useEffect(() => {
    startOrResumeSession(deckId, new Date());
  }, [deckId, startOrResumeSession]);

  useEffect(() => {
    if (!currentCardRef.current || !isTimed) return;

    timeoutFiredRef.current = false;
    const deadline = Date.now() + TIMER_DURATION_MS;
    deadlineRef.current = deadline;

    const tick = (): void => {
      if (timeoutFiredRef.current) return;
      const remaining = Math.max(0, deadline - Date.now());
      setRemainingMs(remaining);

      if (remaining <= 0) {
        timeoutFiredRef.current = true;
        const card = currentCardRef.current;
        if (card) {
          submitAnswerRef.current(card.id, false, true);
        }
      }
    };

    tick();
    const intervalId = setInterval(tick, 100);
    return () => clearInterval(intervalId);
  }, [currentCard?.id, session?.id, session?.mode, isTimed]);

  function submitAnswer(cardId: string, known: boolean, timedOut: boolean): void {
    const result = answerSessionCard(
      cardId,
      known,
      new Date(),
      state.settings.testingMode,
      state.settings.intervals,
      timedOut,
    );

    if (!result) {
      setError('Unable to record answer. No active session.');
      return;
    }

    setShowAnswer(false);
    timeoutFiredRef.current = false;

    const nextUnanswered = getNextUnansweredCard(result.session, cardsByIdRef.current);

    if (!nextUnanswered) {
      onCompleteRef.current(result.session);
    }
  }

  function handleShowAnswer(): void {
    setShowAnswer(true);
  }

  function handleAnswer(known: boolean): void {
    if (!currentCard) return;
    if (timeoutFiredRef.current) return;
    submitAnswer(currentCard.id, known, false);
  }

  function handleFinishEarly(): void {
    if (!session) return;
    const completed = finishSession(new Date());
    if (completed) {
      onComplete(completed);
    }
  }

  if (!session && nearestReviewDateMs !== null) {
    return (
      <div className="page">
        <Nav currentView="study-session" deckName={deckName} onDecks={onBack} onBack={onBack} />
        <div className="page-header">
          <h1 className="page-title">Study Session</h1>
        </div>
        <div className="card">
          <div className="card-body">
            <EmptyState
              icon="📅"
              title="No cards due for review"
              description={`The next card is due for review on ${new Date(nearestReviewDateMs).toLocaleString(undefined, {
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              })}.`}
              action={
                <Button variant="primary" onClick={onBack}>
                  Back to Decks
                </Button>
              }
            />
          </div>
        </div>
      </div>
    );
  }

  if (!session || isComplete) {
    return (
      <div className="page">
        <Nav currentView="study-session" deckName={deckName} onDecks={onBack} onBack={onBack} />
        <div className="page-header">
          <h1 className="page-title">Session Complete</h1>
        </div>
        <div className="card">
          <div className="card-body">
            {stats ? (
              <>
                <h2 className="page-title">Results</h2>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '1rem' }}>
                  <div className="card">
                    <div className="card-body">
                      <h3>Correct Answers</h3>
                      <p style={{ fontSize: '1.5rem', fontWeight: '600' }}>
                        {stats.correct}
                      </p>
                    </div>
                  </div>
                  <div className="card">
                    <div className="card-body">
                      <h3>Incorrect Answers</h3>
                      <p style={{ fontSize: '1.5rem', fontWeight: '600' }}>
                        {stats.incorrect}
                      </p>
                    </div>
                  </div>
                  {isTimed && (
                    <div className="card">
                      <div className="card-body">
                        <h3>Expired Cards</h3>
                        <p style={{ fontSize: '1.5rem', fontWeight: '600' }}>
                          {stats.expiredCount}
                        </p>
                      </div>
                    </div>
                  )}
                  <div className="card">
                    <div className="card-body">
                      <h3>Success Rate</h3>
                      <p style={{ fontSize: '1.5rem', fontWeight: '600' }}>
                        {stats.successPercentage}%
                      </p>
                    </div>
                  </div>
                  <div className="card">
                    <div className="card-body">
                      <h3>Session Duration</h3>
                      <p style={{ fontSize: '1.5rem', fontWeight: '600' }}>
                        {Math.floor(stats.durationSeconds / 60)}m
                        {stats.durationSeconds % 60}s
                      </p>
                    </div>
                  </div>
                  <div className="card">
                    <div className="card-body">
                      <h3>Cards That Changed Box</h3>
                      <p style={{ fontSize: '1.5rem', fontWeight: '600' }}>
                        {stats.cardsChangedBox}
                      </p>
                    </div>
                  </div>
                </div>
              </>
            ) : null}
          </div>
          <div className="card-footer">
            <Button variant="primary" onClick={onBack}>
              Back to Decks
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const isWarning = isTimed && remainingMs <= WARNING_THRESHOLD_MS && remainingMs > 0;
  const isExpired = isTimed && remainingMs <= 0;

  return (
    <div className="page">
      <Nav currentView="study-session" deckName={deckName} onDecks={onBack} onBack={onBack} />
      <div className="page-header">
        <h1 className="page-title">{deckName}</h1>
        <div className="page-actions">
          <span>
            Card {currentIndex + 1} of {session.cardIds.length}
          </span>
        </div>
      </div>

      {error && <p className="error">{error}</p>}

      <div className="card">
        <div className="card-body">
          {isTimed && (
            <div className="timer-display" aria-live="polite">
              <span
                className={isWarning ? 'timer-warning' : 'timer-normal'}
              >
                {Math.ceil(remainingMs / 1000)}s
              </span>
              {isWarning && <span className="timer-warning-text"> — Time running low!</span>}
              {isExpired && <span className="timer-warning-text"> — Time's up!</span>}
            </div>
          )}

          <h2 className="page-title">{currentCard.question}</h2>

          {!showAnswer ? (
            <Button variant="primary" onClick={handleShowAnswer}>
              Show Answer
            </Button>
          ) : (
            <>
              <div
                className="list-item"
                style={{ backgroundColor: 'var(--app-surface)', marginTop: '1rem' }}
              >
                <div className="list-item-content">
                  <div className="list-item-title">Answer</div>
                  <div className="list-item-subtitle">{currentCard.answer}</div>
                </div>
              </div>
              <div className="card-footer">
                <Button
                  variant="primary"
                  onClick={() => handleAnswer(true)}
                  disabled={isExpired}
                >
                  I Knew It
                </Button>
                <Button
                  variant="danger"
                  onClick={() => handleAnswer(false)}
                  disabled={isExpired}
                >
                  I Didn't Know
                </Button>
              </div>
            </>
          )}

          <div className="card-footer" style={{ marginTop: '1rem' }}>
            <Button variant="ghost" size="sm" onClick={handleFinishEarly}>
              Finish Early
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
