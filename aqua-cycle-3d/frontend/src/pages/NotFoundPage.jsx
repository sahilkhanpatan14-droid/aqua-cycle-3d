import { ArrowLeft, Droplets } from "lucide-react";
import { Link } from "react-router-dom";

export default function NotFoundPage() {
  return (
    <div className="relative grid min-h-[100svh] place-items-center px-6">
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute left-1/2 top-1/3 h-[420px] w-[420px] -translate-x-1/2 rounded-full bg-cyan/[0.08] blur-[100px]" />
      </div>
      <div className="relative max-w-md text-center">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl border border-cyan/25 bg-cyan/[0.07] text-cyan">
          <Droplets size={24} />
        </span>
        <p className="mt-6 font-mono text-[11px] uppercase tracking-[0.3em] text-cyan/60">Error 404</p>
        <h1 className="mt-3 font-display text-3xl font-semibold">This flow has leaked.</h1>
        <p className="mt-3 text-sm leading-relaxed text-mist">
          The page you requested does not exist. Head back to the simulation and pick up where you
          left off.
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-2">
          <Link to="/" className="btn-primary btn-sm">
            <ArrowLeft size={13} /> Return home
          </Link>
          <Link to="/app/dashboard" className="btn-ghost btn-sm">
            Open dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}
