import { Droplet } from "lucide-react";
import { Link } from "react-router-dom";

export default function Logo({ to = "/", compact = false }) {
  return (
    <Link to={to} className="group inline-flex items-center gap-3" aria-label="Aqua Cycle 3D home">
      <span className="relative grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-cyan/30 bg-gradient-to-br from-cyan/20 to-aqua/5 shadow-glow">
        <Droplet size={19} className="text-cyan transition group-hover:text-aqua" strokeWidth={2.2} />
        <span className="absolute -right-0.5 -top-0.5 h-1.5 w-1.5 rounded-full bg-aqua shadow-[0_0_8px_2px_rgba(0,255,198,0.55)]" />
      </span>
      {!compact && (
        <span className="flex flex-col leading-none">
          <span className="font-display text-[17px] font-semibold tracking-tight text-ice">
            AQUA<span className="text-gradient">CYCLE</span>
            <sup className="ml-1 rounded border border-cyan/30 px-1 py-[1px] text-[9px] font-medium tracking-normal text-cyan">
              3D
            </sup>
          </span>
          <span className="mt-1 text-[9px] uppercase tracking-[0.2em] text-mist/60">
            Greywater Intelligence
          </span>
        </span>
      )}
    </Link>
  );
}
