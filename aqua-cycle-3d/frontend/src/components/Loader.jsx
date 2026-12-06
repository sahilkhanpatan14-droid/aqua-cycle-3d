export function Spinner({ size = 20, className = "" }) {
  return (
    <span
      className={`inline-block animate-spin rounded-full border-2 border-cyan/20 border-t-cyan ${className}`}
      style={{ width: size, height: size }}
      role="status"
      aria-label="Loading"
    />
  );
}

export default function PageLoader({ label = "Loading simulation data…" }) {
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4 text-sm text-mist">
      <div className="relative grid h-16 w-16 place-items-center">
        <span className="absolute inset-0 animate-ping rounded-full border border-cyan/20" />
        <span className="absolute inset-2 rounded-full border border-aqua/20" />
        <Spinner size={26} />
      </div>
      <p>{label}</p>
    </div>
  );
}

export function CardSkeleton({ rows = 3 }) {
  return (
    <div className="card animate-pulse space-y-3">
      <div className="h-3 w-24 rounded bg-white/10" />
      <div className="h-8 w-40 rounded bg-white/[0.07]" />
      {Array.from({ length: rows }).map((_, index) => (
        <div key={index} className="h-3 w-full rounded bg-white/[0.05]" />
      ))}
    </div>
  );
}
