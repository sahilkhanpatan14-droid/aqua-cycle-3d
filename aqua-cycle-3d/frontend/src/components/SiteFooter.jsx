import { Github, ShieldAlert } from "lucide-react";
import { Link } from "react-router-dom";
import { docsUrl } from "../lib/api";
import { SIMULATION_DISCLAIMER } from "../lib/constants";
import Logo from "./Logo";

export default function SiteFooter() {
  return (
    <footer className="border-t border-white/[0.07] bg-abyss/60">
      <div className="container-page py-14">
        <div className="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr]">
          <div>
            <Logo />
            <p className="mt-4 max-w-sm text-[13px] leading-relaxed text-mist/80">
              Smart greywater treatment simulation and irrigation management. An environmental
              engineering project built as an interactive, full-stack platform.
            </p>
            <div className="mt-5 flex items-center gap-2">
              <span className="chip border-cyan/20 bg-cyan/[0.06] text-cyan">React · Three.js</span>
              <span className="chip border-aqua/20 bg-aqua/[0.06] text-aqua">FastAPI · SQLite</span>
            </div>
          </div>

          <div>
            <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-ice/70">
              Platform
            </p>
            <ul className="space-y-2 text-[13px] text-mist">
              <li><Link to="/register" className="hover:text-cyan">Create account</Link></li>
              <li><Link to="/login" className="hover:text-cyan">Sign in</Link></li>
              <li><a href={docsUrl} target="_blank" rel="noreferrer" className="hover:text-cyan">API documentation</a></li>
            </ul>
          </div>

          <div>
            <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-ice/70">
              Project
            </p>
            <ul className="space-y-2 text-[13px] text-mist">
              <li><a href="#process" className="hover:text-cyan">Treatment pipeline</a></li>
              <li><a href="#workflow" className="hover:text-cyan">Workflow</a></li>
              <li><a href="#impact" className="hover:text-cyan">Environmental impact</a></li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex items-start gap-3 rounded-xl border border-amber-400/20 bg-amber-400/[0.04] p-4">
          <ShieldAlert size={16} className="mt-0.5 shrink-0 text-amber-300" />
          <p className="text-[11px] leading-relaxed text-mist/80">{SIMULATION_DISCLAIMER}</p>
        </div>

        <div className="mt-8 flex flex-col items-start justify-between gap-3 border-t border-white/[0.06] pt-6 text-[11px] text-mist/50 sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} Aqua Cycle 3D · Environmental Science + Computer Science project</p>
          <p className="flex items-center gap-1.5">
            <Github size={12} /> Open source, simulation-only
          </p>
        </div>
      </div>
    </footer>
  );
}
