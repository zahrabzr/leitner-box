# Leitner Box

A client-side flashcard learning application built with React and TypeScript, based on the Leitner spaced-repetition system.

## Overview

Leitner Box helps users organize flashcards into decks and review them at scheduled intervals.

Each flashcard belongs to one of five Leitner boxes. Correct answers move cards forward, while incorrect answers return them to the first box.

All application data is stored locally in the browser using LocalStorage. No backend is required.

## Features

### Core Features
- Deck and flashcard management.
- Five-box Leitner spaced-repetition algorithm.
- Configurable review intervals for testing.
- Normal and timed study sessions.
- Automatic progress persistence.
- Resume unfinished study sessions.
- Search and filter all flashcards.
- JSON import and export.
- Cloze flashcards.
- Responsive user interface.

### Bonus Features
- Undo and Redo during normal study sessions.
- Independent written quizzes with automatic answer checking.

## Technology Stack

- React
- TypeScript
- Vite
- LocalStorage
- CSS

Additional dependencies will be introduced only when justified by project requirements.

## Requirements

Make sure the following tools are installed:

- Node.js (compatible with the selected Vite version).
- pnpm.
- Git.

## Installation

Clone the repository:

```bash
git clone https://github.com/zahrabzr/leitner-box.git
cd leitner-box
```

Install dependencies:

```bash
pnpm install
```

Start the development server:

```bash
pnpm dev
```

## Available Scripts

The exact scripts depend on the project configuration.

Expected commands:

```bash
pnpm dev
pnpm build
pnpm typecheck
```

## Project Structure

The final directory structure will be documented as the implementation progresses.

The project is expected to maintain separation between:

- Domain logic.
- Application operations.
- Infrastructure and persistence.
- React presentation components.

## Data Persistence

All application data is stored in browser LocalStorage.

Data remains available after page reloads in the same browser, but is not synchronized across devices or browsers.

Users can export their decks and flashcards as JSON files for backup and transfer.

## Development Constraints

- No backend.
- No external database.
- No `any`.
- No unnecessary type assertions.
- No unjustified `@ts-ignore`.
- No unnecessary dependencies.
- Business logic must remain independent of UI components.

See `PRD.md` for product requirements and `AGENTS.md` for development instructions.

## Academic Context

This project is developed for:

**Web Programming – Assignment 2: Leitner Box**

Sharif University of Technology  
Department of Computer Engineering  
Fall 1405