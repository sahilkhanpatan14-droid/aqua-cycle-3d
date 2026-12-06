import { ArrowLeft, CheckCircle2, Cpu, Droplets, ShieldCheck } from "lucide-react";
import { Link } from "react-router-dom";
import Logo from "./Logo";

export default function AuthShell({ title, subtitle, children, footer, side = "login" }) {
  return (
    <div className="relative grid min-h-[100svh] lg:grid-cols-[1fr_1.05fr]">
      <div className="flex flex-col px-5 py-8 sm:px-10 lg:px-16">
        <div className="flex items-center justify-between">
          <Logo />
          <Link to="/" className="btn-ghost btn-sm">
            <ArrowLeft size={13} /> Home
          </Link>
        </div>

        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-12">
          <p className="eyebrow mb-3">{side === "login" ? "Welcome back" : "Get started"}</p>
          <h1 className="font-display text-3xl font-semibold leading-tight sm:text-[36px]">{title}</h1>
          <p className="mt-3 text-sm leading-relaxed">{subtitle}</p>
          <div className="mt-8">{children}</div>
          {footer && <div className="mt-6 text-center text-[13px] text-mist">{footer}</div>}
        </div>

        <p className="text-[10px] leading-relaxed text-mist/45">
          Simulation only. Initial values are user-measured; post-treatment values are modelled.
          No sensors, no physical treatment, no laboratory validation.
        </p>
      </div>

      <div className="relative hidden overflow-hidden border-l border-white/[0.07] bg-abyss/50 lg:block">
        <div className="absolute inset-0">
          <div className="absolute left-1/3 top-1/4 h-[420px] w-[420px] animate-pulse-glow rounded-full bg-cyan/[0.1] blur-[100px]" />
          <div className="absolute bottom-1/4 right-1/4 h-[320px] w-[320px] rounded-full bg-aqua/[0.08] blur-[90px]" />
          <div
            className="absolute inset-0 opacity-[0.18]"
            style={{
              backgroundImage:
                "linear-gradient(to right, rgba(0,217,255,0.35) 1px, transparent 1px), linear-gradient(to bottom, rgba(0,217,255,0.35) 1px, transparent 1px)",
              backgroundSize: "56px 56px",
              maskImage: "radial-gradient(ellipse at center, black, transparent 75%)",
            }}
          />
        </div>

        <div className="relative flex h-full flex-col justify-center p-14">
          <div className="max-w-md">
            <span className="chip-cyan mb-6">
              <Cpu size={11} /> 8-stage engineering model
            </span>
            <h2 className="font-display text-[32px] font-semibold leading-tight">
              Measure once.
              <br />
              Understand every <span className="text-gradient">litre.</span>
            </h2>
            <p className="mt-5 text-sm leading-relaxed">
              Aqua Cycle 3D models screening, sedimentation, sand and carbon filtration, UV
              disinfection, storage and an irrigation decision — with every assumption visible.
            </p>

            <div className="mt-9 space-y-4">
              {[
                { icon: Droplets, text: "Register multiple greywater samples with unique IDs" },
                { icon: Cpu, text: "Run the deterministic treatment model in 3D" },
                { icon: ShieldCheck, text: "Explainable decisions with explicit limitations" },
              ].map((item) => (
                <div key={item.text} className="flex items-start gap-3">
                  <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg border border-cyan/20 bg-cyan/[0.07] text-cyan">
                    <item.icon size={14} />
                  </span>
                  <p className="text-[13px] leading-relaxed text-ice/80">{item.text}</p>
                </div>
              ))}
            </div>

            <div className="mt-10 rounded-xl border border-white/10 bg-white/[0.03] p-4">
              <p className="flex items-center gap-2 text-[11px] font-medium text-aqua">
                <CheckCircle2 size={13} /> Your data stays scoped to your account
              </p>
              <p className="mt-1.5 text-[11px] leading-relaxed text-mist/70">
                Passwords are hashed with PBKDF2-HMAC-SHA256. Every sample and session query is
                filtered by the authenticated user.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
