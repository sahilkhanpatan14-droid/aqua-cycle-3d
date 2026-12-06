import { Droplets, Waves } from "lucide-react";

export default function CanvasFallback({ title = "3D scene unavailable", message, compact = false }) {
  return (
    <div
      className={`relative flex w-full items-center justify-center overflow-hidden rounded-2xl border border-cyan/15 bg-gradient-to-br from-abyss via-navy to-deep ${
        compact ? "min-h-[220px]" : "min-h-[360px]"
      }`}
    >
      <div
        className="pointer-events-none absolute inset-0 opacity-40"
        style={{
          backgroundImage:
            "radial-gradient(circle at 30% 25%, rgba(0,217,255,0.22), transparent 45%), radial-gradient(circle at 70% 70%, rgba(0,255,198,0.16), transparent 45%)",
        }}
      />
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.16]"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(0,217,255,0.4) 1px, transparent 1px), linear-gradient(to bottom, rgba(0,217,255,0.4) 1px, transparent 1px)",
          backgroundSize: "40px 40px",
        }}
      />
      <div className="relative z-10 max-w-sm px-6 py-10 text-center">
        <span className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-full border border-cyan/30 bg-cyan/10 text-cyan">
          <Waves size={22} />
        </span>
        <h3 className="font-display text-base font-semibold text-ice">{title}</h3>
        <p className="mt-2 text-sm leading-relaxed text-mist">
          {message ||
            "This device could not start WebGL, so the interactive 3D view is disabled. Every treatment stage, control and data point below remains fully usable."}
        </p>
        <p className="mt-4 inline-flex items-center gap-1.5 text-[11px] text-aqua/80">
          <Droplets size={12} /> 2D data view active
        </p>
      </div>
    </div>
  );
}
