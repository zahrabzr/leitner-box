# Agent Instructions

## 1. Project Context

This repository contains a client-side Leitner Box flashcard application built with React and TypeScript.

Before making changes, read:
- `PRD.md`
- `README.md`
- `AGENTS.md`

The PRD defines product requirements. This file defines development constraints and agent behavior.

## 2. Mandatory Rules

- Use TypeScript for all application logic.
- Do not use `any`.
- Do not use unnecessary type assertions (`as`).
- Do not use `@ts-ignore` or `@ts-expect-error` to hide errors.
- Do not introduce a backend or external database.
- Use LocalStorage for application persistence.
- Do not install dependencies without explaining why they are needed.
- Avoid duplicated logic and unnecessarily large components.
- Keep business logic independent of React components.
- Do not silently remove existing functionality.
- Do not modify unrelated files.
- Do not assume a requirement is optional unless the PRD says so.

## 3. Architecture Guidelines

Keep the project modular and maintain clear separation of responsibilities.

Expected logical separation:

- **Domain:** Data types, entities, validation rules, and Leitner business logic.
- **Application:** Use cases and coordination of application operations.
- **Infrastructure:** LocalStorage access, serialization, and data persistence.
- **Presentation:** React pages, components, hooks, and UI state.

The exact directory structure can be proposed and reviewed before implementation.

Do not introduce unnecessary abstractions or design patterns.

## 4. Data Integrity

- Validate data loaded from LocalStorage.
- Handle missing, malformed, or corrupted stored data safely.
- Preserve existing valid data whenever possible.
- Validate imported JSON completely before modifying application state.
- Keep card IDs stable when editing existing cards.
- Preserve Leitner progress for unchanged cloze cards.
- Prevent duplicate study-session submissions.
- Persist study progress immediately after each answer.

## 5. Study Logic

- Implement Leitner transitions in pure, independently testable functions.
- Keep review intervals configurable between days and minutes.
- Sort due cards by their scheduled review date.
- Do not update unanswered cards.
- Ensure only one unfinished study session exists at a time.
- Handle timed sessions without relying solely on decrementing counters.
- Prevent timer callbacks from submitting an answer more than once.
- Do not allow timed-mode Undo or Redo.

## 6. React Guidelines

- Keep state as close as possible to the components that need it.
- Use shared state only when multiple components genuinely need it.
- Derive filtered and searched card lists instead of storing duplicate copies.
- Clean up timers and event listeners in effects.
- Avoid unnecessary re-renders and effects.
- Keep components focused and reasonably small.
- Use semantic HTML and accessible controls.

## 7. Development Workflow

Work incrementally.

Before implementing a feature:
1. Read the relevant requirements in `PRD.md`.
2. Explain the proposed implementation briefly.
3. Identify important edge cases.
4. Wait for approval when the change involves architectural decisions or ambiguous requirements.

After implementing a feature:
1. Run relevant tests.
2. Run TypeScript typechecking.
3. Run the production build when appropriate.
4. Report changed files.
5. Explain important implementation decisions.
6. Report any known limitations.

Do not claim that a feature works without testing it.

## 8. Git Guidelines

- Make focused commits.
- Each commit should represent one meaningful task.
- Use descriptive commit messages.
- Never use vague messages such as `update`, `changes`, or `final`.
- Do not commit `node_modules/`, `dist/`, build artifacts, or local-only configuration.

## 9. Agent Communication

- Ask questions when requirements are ambiguous.
- Do not invent product requirements.
- Explain trade-offs when multiple approaches are reasonable.
- Prefer simple and maintainable solutions.
- Do not rewrite large parts of the project without a clear reason.
- Clearly distinguish implemented, tested, and unverified functionality.