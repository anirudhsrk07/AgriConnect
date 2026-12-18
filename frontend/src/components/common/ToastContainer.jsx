import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import { useApp } from '../../context/useApp';

export default function ToastContainer() {
  const { toasts, dismissToast } = useApp();

  if (!toasts.length) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-[calc(100vw-2rem)] pointer-events-none"
    >
      {toasts.map((toast) => {
        const isError = toast.type === 'error';
        const isInfo = toast.type === 'info';
        return (
          <div
            key={toast.id}
            role="status"
            className={`pointer-events-auto flex items-start gap-3 rounded-xl border px-4 py-3 shadow-lg text-sm font-medium ${
              isError
                ? 'bg-[#FEF7F6] border-[#F2C8C4] text-[#9F2920]'
                : isInfo
                ? 'bg-[#FAF8F3] border-[#D7CEBD] text-[#1B4332]'
                : 'bg-[#1B4332] border-[#143326] text-white'
            }`}
          >
            {isError ? (
              <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5" aria-hidden="true" />
            ) : isInfo ? (
              <Info className="h-5 w-5 shrink-0 mt-0.5 text-[#2D6A4F]" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="h-5 w-5 shrink-0 mt-0.5 text-[#74C69D]" aria-hidden="true" />
            )}
            <span className="flex-1 leading-snug">{toast.message}</span>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="rounded-lg p-1 opacity-80 hover:opacity-100"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
