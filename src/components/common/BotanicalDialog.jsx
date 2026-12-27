import { useEffect, useRef } from 'react';

// Mount while open. The native top layer keeps keyboard focus inside the
// dialog and above sticky headers, even inside a transformed product card.
export default function BotanicalDialog({ label, onClose, children, backdropDismiss = true }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-label={label}
      className="botanical-dialog"
      onCancel={event => {
        event.preventDefault();
        onClose?.();
      }}
      onClick={event => {
        if (backdropDismiss && event.target === event.currentTarget) onClose?.();
      }}
    >
      {children}
    </dialog>
  );
}
