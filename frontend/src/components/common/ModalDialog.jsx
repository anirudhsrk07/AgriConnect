import { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';

/**
 * Accessible native <dialog> modal wrapper following Modern Web Guidance:
 * - Opens via showModal() for automatic top-layer, inert page, and Esc handling.
 * - Supports light-dismiss pointerdown/pointerup outside bounds.
 * - Never duplicates role="dialog" or aria-modal.
 */
export default function ModalDialog({
  open,
  onClose,
  title,
  subtitle,
  children,
  maxWidthClass = 'max-w-lg',
}) {
  const dialogRef = useRef(null);
  const titleId = useId();
  const pointerDownOutside = useRef(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  const isOutsideDialogBox = (e, dialog) => {
    const rect = dialog.getBoundingClientRect();
    return (
      e.clientX < rect.left ||
      e.clientX > rect.right ||
      e.clientY < rect.top ||
      e.clientY > rect.bottom
    );
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={() => {
        if (dialogRef.current) dialogRef.current.returnValue = '';
        onClose?.();
      }}
      onPointerDown={(e) => {
        if (dialogRef.current) {
          pointerDownOutside.current = isOutsideDialogBox(e, dialogRef.current);
        }
      }}
      onPointerUp={(e) => {
        if (
          pointerDownOutside.current &&
          dialogRef.current &&
          isOutsideDialogBox(e, dialogRef.current)
        ) {
          onClose?.();
        }
        pointerDownOutside.current = false;
      }}
      className={`w-full ${maxWidthClass} rounded-2xl bg-white text-[#1E2923] shadow-2xl border border-[#E2DACB]`}
    >
      {open ? (
        <div className="flex flex-col max-h-[calc(100dvh-2.5rem)]">
          <div className="flex items-start justify-between gap-4 border-b border-[#EFE9DC] px-6 py-4">
            <div>
              <h1 id={titleId} className="font-display text-xl font-semibold text-[#1B4332]">
                {title}
              </h1>
              {subtitle && (
                <p className="mt-0.5 text-sm text-[#526258]">{subtitle}</p>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={`Close ${title}`}
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[#526258] hover:bg-[#F2ECE0] hover:text-[#1B4332] transition-colors"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
          <div className="overflow-y-auto px-6 py-5">{children}</div>
        </div>
      ) : null}
    </dialog>
  );
}
