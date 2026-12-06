import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { useEffect } from "react";

export default function Modal({ open, onClose, title, subtitle, children, footer, width = "max-w-lg" }) {
  useEffect(() => {
    if (!open) return undefined;
    const handleKey = (event) => {
      if (event.key === "Escape") onClose?.();
    };
    document.addEventListener("keydown", handleKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", handleKey);
      document.body.style.overflow = previous;
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[80] flex items-end justify-center p-0 sm:items-center sm:p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <div
            className="absolute inset-0 bg-abyss/85 backdrop-blur-sm"
            onClick={onClose}
            aria-hidden="true"
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={title}
            initial={{ opacity: 0, y: 30, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 320, damping: 30 }}
            className={`relative max-h-[92vh] w-full ${width} overflow-y-auto rounded-t-2xl border border-cyan/20 bg-deep shadow-glow sm:rounded-2xl`}
          >
            <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-white/10 bg-deep/95 px-5 py-4 backdrop-blur-xl">
              <div>
                <h2 className="font-display text-lg font-semibold text-ice">{title}</h2>
                {subtitle && <p className="mt-1 text-xs text-mist">{subtitle}</p>}
              </div>
              <button
                onClick={onClose}
                className="rounded-lg border border-white/10 p-1.5 text-mist transition hover:border-cyan/40 hover:text-cyan"
                aria-label="Close dialog"
              >
                <X size={16} />
              </button>
            </div>
            <div className="px-5 py-5">{children}</div>
            {footer && <div className="border-t border-white/10 px-5 py-4">{footer}</div>}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
