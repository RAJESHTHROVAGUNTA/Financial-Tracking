import { useState } from 'react';
import Alert from './Alert.jsx';
import Dialog from './Dialog.jsx';

export default function ConfirmDialog({ title, message, confirmLabel, onConfirm, onClose }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function handleConfirm() {
    setBusy(true);
    try {
      await onConfirm();
    } catch (failure) {
      setError(failure.message);
      setBusy(false);
    }
  }

  return (
    <Dialog title={title} onClose={onClose} busy={busy}>
      <p>{message}</p>
      {error && <Alert message={error} />}
      <div className="dialog-actions">
        <button type="button" className="button quiet" disabled={busy} onClick={onClose}>
          Cancel
        </button>
        <button type="button" className="button danger" disabled={busy} onClick={handleConfirm}>
          {confirmLabel}
        </button>
      </div>
    </Dialog>
  );
}
