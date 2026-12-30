import { useId, useLayoutEffect, useRef } from 'react';

/** Uses the browser's own <dialog>, which traps focus and closes with Escape. */
export default function Dialog({ title, onClose, busy = false, children }) {
  const ref = useRef(null);
  const titleId = useId();

  // A layout effect closes the dialog before React removes it, so the browser can return
  // focus to the button that opened it.
  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault(); // Let React remove the dialog, so its state stays in charge.
        if (!busy) onClose(); // A request in progress can no longer be cancelled.
      }}
    >
      <h2 id={titleId}>{title}</h2>
      {children}
    </dialog>
  );
}
