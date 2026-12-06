import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, CheckCircle2, Info, X } from "lucide-react";
import { createContext, useCallback, useContext, useRef, useState } from "react";

const ToastContext = createContext(null);

const TONE = {
  success: { icon: CheckCircle2, className: "border-aqua/30 text-aqua" },
  error: { icon: AlertTriangle, className: "border-red-400/40 text-red-300" },
  info: { icon: Info, className: "border-cyan/30 text-cyan" },
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const counter = useRef(0);

  const dismiss = useCallback((id) => {
    setToasts((items) => items.filter((item) => item.id !== id));
  }, []);

  const push = useCallback(
    (message, tone = "info") => {
      const id = ++counter.current;
      setToasts((items) => [...items.slice(-3), { id, message, tone }]);
      setTimeout(() => dismiss(id), 5000);
    },
    [dismiss]
  );

  return (
    <ToastContext.Provider value={{ push }}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-4 z-[90] flex flex-col items-center gap-2 px-4 sm:bottom-auto sm:right-5 sm:top-5 sm:items-end">
        <AnimatePresence>
          {toasts.map((toast) => {
            const { icon: Icon, className } = TONE[toast.tone] || TONE.info;
            return (
              <motion.div
                key={toast.id}
                initial={{ opacity: 0, y: 12, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 8, scale: 0.97 }}
                className={`pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-xl border bg-deep/95 px-4 py-3 text-sm backdrop-blur-xl ${className}`}
                role="status"
              >
                <Icon size={18} className="mt-0.5 shrink-0" />
                <p className="flex-1 text-ice/90">{toast.message}</p>
                <button
                  onClick={() => dismiss(toast.id)}
                  className="text-mist transition hover:text-ice"
                  aria-label="Dismiss notification"
                >
                  <X size={15} />
                </button>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error("useToast must be used inside ToastProvider");
  return context;
}
