import { AlertTriangle, RotateCw } from "lucide-react";

export default function ErrorPanel({ message, onRetry, compact = false }) {
  return (
    <div
      className={`rounded-2xl border border-red-400/25 bg-red-500/[0.05] ${
        compact ? "px-4 py-3" : "p-6"
      }`}
    >
      <div className="flex items-start gap-3">
        <AlertTriangle size={18} className="mt-0.5 shrink-0 text-red-300" />
        <div className="flex-1">
          <p className="text-sm font-medium text-red-200">Something went wrong</p>
          <p className="mt-1 text-xs leading-relaxed text-mist">{message}</p>
          {onRetry && (
            <button onClick={onRetry} className="btn-ghost btn-sm mt-3">
              <RotateCw size={12} /> Try again
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
