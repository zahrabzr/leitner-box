# Product Requirements Document (PRD)
## Leitner Box – Flashcard Learning Application

### 1. Product Overview

Leitner Box is a client-side flashcard learning application based on the Leitner spaced-repetition system.

Users can create collections (decks), manage flashcards, and review cards according to their scheduled review dates. Each flashcard belongs to one of five Leitner boxes. Correct answers move cards to higher boxes, while incorrect answers return them to the first box.

The application is built with React and TypeScript. All application data must be stored locally in the browser using LocalStorage. No backend or external database is required.

### 2. Goals

- Provide a complete flashcard management experience.
- Implement the Leitner spaced-repetition algorithm correctly.
- Support normal and timed study sessions.
- Preserve application data and unfinished sessions across page reloads.
- Provide a responsive and accessible user interface.
- Maintain a clean, modular, and strongly typed codebase.

### 3. Target Users

Students and individuals who want to memorize information through repeated, scheduled practice.

### 4. Functional Requirements

#### 4.1. Deck Management

Users must be able to:
- Create, view, edit, and delete decks.
- Assign a unique, non-empty name to each deck.
- View the total number of flashcards in each deck.
- View the number of flashcards currently due for review.
- Confirm before deleting a deck.

Deleting a deck must also delete its flashcards and any unfinished study session associated with it.

#### 4.2. Flashcard Management

Users must be able to:
- Create, view, edit, and delete flashcards within a deck.
- Provide a non-empty question and answer.
- Assign new cards to Box 1.
- Make new cards immediately available for review.

Each flashcard must have a unique identifier, question, answer, deck identifier, current box, and next review date.

#### 4.3. Leitner Algorithm

The Leitner algorithm must be implemented independently of UI components.

Rules:
- A correct answer moves the card to the next box.
- An incorrect answer moves the card back to Box 1.
- A correct answer in Box 5 keeps the card in Box 5.

Review intervals:

| Box | Interval |
|---|---|
| 1 | 1 day |
| 2 | 2 days |
| 3 | 4 days |
| 4 | 8 days |
| 5 | 16 days |

A testing mode must allow intervals to be calculated in minutes instead of days.

The next review date must be calculated using the interval associated with the card's new box after each answer.

#### 4.4. Study Sessions

Users must be able to start a study session for a selected deck containing only due flashcards.

Requirements:
- Display due cards in ascending order of their next review date, with the oldest due card first.
- Show the question before revealing the answer.
- Allow users to mark an answer as either "Known" or "Unknown".
- Save each answer immediately.
- Display session progress and correct/incorrect answer counts.
- Allow users to finish a session early.
- Leave unanswered cards unchanged.
- Allow only one unfinished study session at a time.
- Resume an unfinished session after a page reload, continuing from the same unanswered card.

If no cards are due, the application must not create a session and must display the nearest upcoming review date.

An early-finished session must be marked as completed. Its recorded answers and statistics must be preserved, while unanswered cards must remain unchanged.

At completion, display:
- Number of correct answers.
- Number of incorrect answers.
- Success percentage.
- Session duration.
- Number of cards whose box changed.
- Number of timed-out cards in timed mode.

#### 4.5. Timed Study Mode

Each card has a 15-second time limit.

Requirements:
- Start the timer when the question is displayed.
- Continue the timer while the answer is revealed.
- Display a visual warning during the final five seconds.
- Automatically record an incorrect answer when time expires.
- Move to the next card after timeout.
- Prevent duplicate answer submissions.
- Handle browser tab visibility changes correctly.
- Restart the current card's timer from the beginning after a page reload.

Timer calculations must use actual timestamps or deadlines rather than relying only on decrementing counters. This ensures that elapsed time is handled correctly when the browser tab becomes inactive.

#### 4.6. Search and Filtering

The All Cards page must provide:
- Search by question or answer.
- Case-insensitive English text matching.
- Filtering by due, not due, or all cards.
- Combined search and filtering.

Filtered results must be derived from the original card data rather than stored as a replacement for it.

#### 4.7. Import and Export

Users must be able to:
- Export decks and flashcards as a JSON file.
- Import previously exported JSON files.

Import requirements:
- Validate the entire file before applying any changes.
- Reject invalid files.
- Preserve existing application data if validation fails.
- Replace all existing application data with imported data after successful validation and user confirmation.
- Ensure imported data follows the application's data model and integrity rules.

#### 4.8. Local Persistence

All application data must be stored in LocalStorage, including:
- Decks.
- Flashcards.
- Review progress.
- Unfinished study sessions.
- Application settings.

The application must handle missing, malformed, or corrupted LocalStorage data without crashing.

Data loading and validation must be handled safely so invalid stored values cannot silently break the application.

#### 4.9. Cloze Flashcards

Users must be able to create flashcards using text containing bracketed blanks.

Example:

`The capital of Iran is [Tehran].`

Requirements:
- Each bracketed phrase creates one separate flashcard.
- Each generated card hides only its corresponding phrase.
- The hidden phrase becomes visible when the answer is revealed.
- Each generated card has independent Leitner progress and review scheduling.
- Editing cloze text must preserve the review state of unchanged blanks.
- Existing blanks must be identified by the exact text inside their brackets.
- Newly added blank phrases should create new cards.
- Removed blank phrases should delete their corresponding cards.
- If the same blank phrase occurs multiple times, each occurrence must be handled consistently and matched by occurrence order.
- Reject unmatched brackets and text containing no valid blanks.

When editing cloze text, unchanged blank phrases must retain their existing card IDs, box numbers, and review dates.

#### 4.10. Undo and Redo (Bonus)

For normal study sessions:
- Undo must reverse the most recent answer.
- Restore the card's previous Leitner state and session statistics.
- Redo must reapply an undone answer.
- A new answer after Undo must clear the Redo history.
- Undo and Redo must be disabled in timed mode.
- History must be cleared after reload or session completion.

#### 4.11. Written Quiz (Bonus)

Users must be able to start an independent written quiz for a selected deck.

Requirements:
- Show the question without revealing the answer.
- Allow the user to type an answer.
- Compare answers after trimming leading and trailing whitespace.
- Display the result and correct answer.
- Show the final number of correct and incorrect answers.
- For each incorrect answer, show the question, user's answer, and correct answer.
- Written quizzes must not modify Leitner boxes or review schedules.

### 5. User Interface Requirements

The application must include the following sections:
- Decks.
- Flashcards.
- Study Sessions.
- All Cards.
- Settings.

Additional requirements:
- Responsive layout for desktop and mobile.
- Appropriate empty, error, and loading states.
- A consistent color palette defined through CSS variables.
- Consistent spacing and typography scales.
- Study mode should keep the flashcard as the primary visual focus.
- Respect the `prefers-reduced-motion` browser preference.

### 6. Non-Functional Requirements

- Use React and TypeScript.
- The application must be fully client-side.
- No backend dependency.
- Use LocalStorage for persistence.
- Keep business logic separate from UI components.
- Avoid unnecessary dependencies and duplicated code.
- Use explicit TypeScript types.
- Do not use `any`, unnecessary type assertions (`as`), or `@ts-ignore`.
- Ensure typecheck and production build complete without errors.

### 7. Out of Scope

Unless explicitly required by the assignment, the following are outside the project scope:
- Backend services.
- User authentication.
- Cloud synchronization.
- Multi-user collaboration.
- Remote databases.

### 8. Completion Criteria

The project is considered complete when:
- All mandatory features are implemented.
- Leitner transitions and review intervals work correctly.
- Data persists after page reloads.
- Unfinished study sessions resume correctly.
- Early session termination preserves recorded answers and leaves unanswered cards unchanged.
- Timed mode handles expiration and duplicate submissions.
- Import and export validation works, including safe replacement of existing data.
- Cloze cards preserve existing review progress when edited.
- Bonus features work correctly if implemented.
- The application is responsive.
- TypeScript typecheck and production build pass without errors.
- The required PDF report is prepared.