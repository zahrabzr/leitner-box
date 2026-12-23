import { useState, type ChangeEvent } from 'react';
import type {
  ApplicationSettings,
  Deck,
  Flashcard,
  StudySession,
} from '../../domain/entities';
import { Button } from './Button.tsx';
import { ConfirmDialog } from './ConfirmDialog.tsx';
import { exportApplication, importApplication } from '../../domain/services/import-export';

interface ImportExportDialogProps {
  open: boolean;
  onClose: () => void;
  state: {
    decks: Deck[];
    flashcards: Flashcard[];
    studySessions: StudySession[];
    settings: ApplicationSettings;
  };
  replaceAll: (next: {
    decks: Deck[];
    flashcards: Flashcard[];
    studySessions: StudySession[];
    settings: ApplicationSettings;
  }) => void;
}

export function ImportExportDialog({
  open,
  onClose,
  state,
  replaceAll,
}: ImportExportDialogProps) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [importError, setImportError] = useState('');
  const [pendingState, setPendingState] = useState<{
    decks: Deck[];
    flashcards: Flashcard[];
    studySessions: StudySession[];
    settings: ApplicationSettings;
  } | null>(null);

  function handleExport(): void {
    const json = exportApplication(state);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `leitner-box-export-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
  }

  function handleImportFile(e: ChangeEvent<HTMLInputElement>): void {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportError('');
    const reader = new FileReader();
    reader.onload = () => {
      const result = importApplication(reader.result as string);
      if (!result.ok) {
        setImportError(result.errors.join('\n'));
        return;
      }
      setPendingState(result.state);
      setConfirmOpen(true);
    };
    reader.onerror = () => {
      setImportError('Failed to read the uploaded file.');
    };
    reader.readAsText(file);
    e.target.value = '';
  }

  function handleConfirmImport(): void {
    if (!pendingState) return;
    replaceAll(pendingState);
    setPendingState(null);
    setConfirmOpen(false);
    onClose();
  }

  return (
    <>
      <div
        className="dialog-overlay"
        role="dialog"
        aria-modal="true"
        style={{ display: open ? 'flex' : 'none' }}
      >
        <div className="dialog">
          <h2 className="dialog-title">Import / Export</h2>
          <div className="card-body" style={{ padding: 0 }}>
            <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem' }}>
              <Button variant="primary" onClick={handleExport}>
                Export Data
              </Button>
            </div>
            <p className="input-label">
              Export downloads your decks, flashcards, study progress, and
              settings as a JSON file. Import replaces all current data with the
              selected file.
            </p>
            {importError && <p className="error">{importError}</p>}
            <label className="input-label">Import JSON file</label>
            <input
              type="file"
              accept=".json"
              onChange={handleImportFile}
              className="input"
            />
          </div>
          <div className="dialog-actions">
            <Button variant="ghost" onClick={onClose}>
              Close
            </Button>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        onClose={() => {
          setConfirmOpen(false);
          setPendingState(null);
        }}
        onConfirm={handleConfirmImport}
        title="Confirm Import"
        description="This will replace all your current decks, flashcards, study sessions, and settings with the imported data. This cannot be undone."
        confirmLabel="Import"
        cancelLabel="Cancel"
        confirmVariant="danger"
      />
    </>
  );
}
