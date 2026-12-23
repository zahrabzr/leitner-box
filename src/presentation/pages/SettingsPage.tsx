import { useState, type ChangeEvent } from 'react';
import type { LeitnerBox } from '../../domain/types';
import { validateIntervals, toIntervalMap } from '../../domain/services/settings';
import { Button } from '../components/Button';
import { Input } from '../components/Input';
import { Nav } from '../components/Nav';
import { ImportExportDialog } from '../components/ImportExportDialog';
import { useAppState } from '../../app/use-app-state';

interface SettingsPageProps {
  onBack: () => void;
}

export function SettingsPage({ onBack }: SettingsPageProps) {
  const { state, updateSettings, replaceAll } = useAppState();
  const { testingMode, intervals } = state.settings;

  const unit = testingMode ? 'minutes' : 'days';

  const [intervalInputs, setIntervalInputs] = useState<Record<LeitnerBox, string>>(
    { 1: String(intervals[1]), 2: String(intervals[2]), 3: String(intervals[3]), 4: String(intervals[4]), 5: String(intervals[5]) },
  );
  const [saveError, setSaveError] = useState<Record<LeitnerBox, string> | string>('');
  const [importOpen, setImportOpen] = useState(false);

  function handleTestingModeChange(e: ChangeEvent<HTMLInputElement>): void {
    updateSettings({ testingMode: e.target.checked });
    setSaveError('');
  }

  function handleIntervalChange(box: LeitnerBox, e: ChangeEvent<HTMLInputElement>): void {
    setIntervalInputs(prev => ({ ...prev, [box]: e.target.value }));
    setSaveError('');
  }

  function handleSave(): void {
    const raw: Record<LeitnerBox, string | number | null | undefined> = {} as Record<
      LeitnerBox,
      string | number | null | undefined
    >;
    for (const box of [1, 2, 3, 4, 5] as LeitnerBox[]) {
      raw[box] = intervalInputs[box];
    }

    const validation = validateIntervals(raw);
    if (!validation.valid) {
      const fieldErrors: Record<LeitnerBox, string> = {} as Record<
        LeitnerBox,
        string
      >;
      for (const e of validation.errors) {
        fieldErrors[e.box] = e.message;
      }
      setSaveError(fieldErrors);
      return;
    }

    const nextIntervals = toIntervalMap(raw);
    updateSettings({ testingMode, intervals: nextIntervals });
  }

  function resetIntervals(): void {
    setIntervalInputs({ 1: '1', 2: '2', 3: '4', 4: '8', 5: '16' });
    setSaveError('');
  }

  return (
    <div className="page">
      <Nav currentView="settings" onDecks={onBack} onBack={onBack} />
      <div className="page-header">
        <h1 className="page-title">Settings</h1>
      </div>

      <div className="card">
        <div className="card-body">
          <h2 className="page-title">Testing Mode</h2>
          <div className="input-group" style={{ marginBottom: '1rem' }}>
            <label className="input-label">
              <input
                type="checkbox"
                checked={testingMode}
                onChange={handleTestingModeChange}
              />
              {' '}
              Enable testing mode (intervals calculated in {unit})
            </label>
          </div>
          <p className="input-label">
            When testing mode is enabled, review intervals use minutes instead of days.
          </p>
        </div>
      </div>

      <div className="card">
        <div className="card-body">
          <h2 className="page-title">Review Intervals by Box</h2>
          <p className="input-label">
            Intervals are displayed in {unit}. Enter a positive whole number for each box.
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '0.75rem' }}>
            {[1, 2, 3, 4, 5].map(box => {
              const inputId = `interval-box-${box}`;
              return (
                  <div key={box} className="input-group">
                    <label className="input-label" htmlFor={inputId}>
                      Box {box} interval
                    </label>
                    <Input
                      id={inputId}
                      value={intervalInputs[box as LeitnerBox]}
                      onChange={e => handleIntervalChange(box as LeitnerBox, e)}
                      error={saveError[box as LeitnerBox]}
                    />
                    <span className="input-label" style={{ color: 'var(--app-text-secondary)', fontSize: '0.875rem' }}>
                      {unit}
                    </span>
                  </div>
              );
            })}
          </div>

          {saveError && typeof saveError === 'string' && (
            <p className="error">{saveError}</p>
          )}

          <div className="card-footer" style={{ marginTop: '1rem' }}>
            <Button variant="ghost" size="sm" onClick={resetIntervals}>
              Reset to defaults
            </Button>
            <Button variant="primary" size="sm" onClick={handleSave}>
              Save
            </Button>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-body">
          <h2 className="page-title">Import / Export Data</h2>
          <p className="input-label">
            Export your decks, flashcards, study progress, and settings to a JSON
            file. Import replaces all current data with a previously exported
            file.
          </p>
          <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
            <Button variant="primary" size="sm" onClick={() => setImportOpen(true)}>
              Import / Export
            </Button>
          </div>
        </div>
      </div>

      <ImportExportDialog
        open={importOpen}
        onClose={() => setImportOpen(false)}
        state={state}
        replaceAll={replaceAll}
      />
    </div>
  );
}
