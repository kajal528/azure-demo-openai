import { useEffect } from "react";
import { AlertCircle, X } from "lucide-react";

interface Props {
  message: string;
  onClose: () => void;
}

// A small message that appears at the top and disappears by itself
const Toast = ({ message, onClose }: Props) => {
  useEffect(() => {
    const timer = setTimeout(onClose, 7000);
    return () => clearTimeout(timer);
  }, [message, onClose]);

  return (
    <div
      role="alert"
      className="fixed left-1/2 top-4 z-50 flex w-[min(92vw,28rem)] -translate-x-1/2 animate-fade-in items-start gap-3 rounded-xl border border-red-200 dark:border-red-900 bg-white dark:bg-slate-900 p-4 shadow-xl"
    >
      <AlertCircle size={20} className="mt-0.5 shrink-0 text-red-500" />
      <p className="flex-1 text-sm text-slate-700 dark:text-slate-200">{message}</p>
      <button
        type="button"
        aria-label="Dismiss"
        onClick={onClose}
        className="text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300"
      >
        <X size={16} />
      </button>
    </div>
  );
};

export default Toast;
