import { motion } from "framer-motion";
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  Beaker,
  CheckCircle2,
  Cpu,
  Droplets,
  Fingerprint,
  Gauge,
  Globe2,
  Layers,
  Leaf,
  Recycle,
  ShieldCheck,
  Sparkles,
  Sprout,
  Sun,
  Waves,
  Wind,
} from "lucide-react";
import { Suspense, lazy, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import Counter from "../components/Counter";
import SiteFooter from "../components/SiteFooter";
import SiteNav from "../components/SiteNav";
import { STAGES } from "../lib/constants";
import { useWebGLSupport } from "../three/useEnv";

const HeroEarth = lazy(() => import("../three/HeroEarth"));

const PROCESS_ICONS = {
  collection: Droplets,
  screening: Layers,
  sedimentation: Wind,
  sand_filtration: Gauge,
  carbon_filtration: Sparkles,
  disinfection: Sun,
  quality_monitoring: Activity,
  storage: Recycle,
};

const STATS = [
  { value: 8, suffix: "", label: "Treatment stages modelled", hint: "Collection → storage" },
  { value: 3, suffix: "", label: "Screened water parameters", hint: "pH · TDS · turbidity" },
  { value: 100, suffix: "%", label: "Measured inputs preserved", hint: "Simulation never overwrites" },
  { value: 1, suffix: "", label: "Decision engine", hint: "Rule-based, explainable" },
];

const BENEFITS = [
  {
    icon: Recycle,
    title: "Second-life water",
    body: "Greywater from baths, basins, laundry and kitchens becomes a modelled irrigation resource instead of a waste stream.",
  },
  {
    icon: Leaf,
    title: "Freshwater relief",
    body: "Every litre approved and applied in the simulation is a litre of mains water the garden does not draw.",
  },
  {
    icon: Cpu,
    title: "Transparent models",
    body: "Each stage records its arithmetic. Assumptions and thresholds live in one editable configuration file.",
  },
  {
    icon: ShieldCheck,
    title: "Honest screening",
    body: "The decision engine states clearly what pH, TDS and turbidity can and cannot prove about microbial safety.",
  },
];

const SAMPLE_SOURCES = [
  { name: "Bathroom", ph: "6.4–7.6", tds: "180–480 ppm", note: "Soap, hair, skin cells" },
  { name: "Wash basin", ph: "6.6–7.8", tds: "150–380 ppm", note: "Handwash, toothpaste" },
  { name: "Laundry", ph: "7.4–9.2", tds: "320–900 ppm", note: "Detergents, lint, fibres" },
  { name: "Kitchen", ph: "5.6–7.2", tds: "380–1100 ppm", note: "Fats, food solids, organics" },
];

function useInView(options = { threshold: 0.25 }) {
  const ref = useRef(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const node = ref.current;
    if (!node || typeof IntersectionObserver === "undefined") {
      setInView(true);
      return undefined;
    }
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        setInView(true);
        observer.disconnect();
      }
    }, options);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  return [ref, inView];
}

function Reveal({ children, delay = 0, className = "" }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 22 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.6, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export default function HomePage() {
  const webgl = useWebGLSupport();
  const [statsRef, statsInView] = useInView({ threshold: 0.4 });

  return (
    <div className="relative">
      <SiteNav />

      {/* HERO */}
      <section className="relative flex min-h-[100svh] items-center overflow-hidden pb-16 pt-28">
        <div className="pointer-events-none absolute inset-0 -z-10">
          <div className="absolute left-1/2 top-0 h-[560px] w-[900px] -translate-x-1/2 rounded-full bg-cyan/[0.07] blur-[120px]" />
          <div className="absolute -left-24 bottom-0 h-[380px] w-[380px] rounded-full bg-aqua/[0.06] blur-[100px]" />
          <div className="grid-overlay" />
        </div>

        <div className="container-page grid grid-cols-1 items-center gap-14 lg:grid-cols-[1.05fr_0.95fr]">
          <div className="min-w-0">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="mb-6 flex flex-wrap items-center gap-2"
            >
              <span className="chip-cyan">
                <Fingerprint size={11} /> Simulation platform
              </span>
              <span className="chip-muted">
                <Beaker size={11} /> Sample-first workflow
              </span>
              <span className="chip-aqua">
                <Globe2 size={11} /> Environmental engineering
              </span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.75, delay: 0.05 }}
              className="font-display text-[2.6rem] font-semibold leading-[1.06] tracking-[-0.03em] sm:text-6xl xl:text-[4.35rem]"
            >
              Transform Greywater Into{" "}
              <span className="relative inline-block">
                <span className="text-gradient">Sustainable Irrigation.</span>
                <motion.span
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ duration: 1.1, delay: 0.8, ease: "easeInOut" }}
                  className="absolute -bottom-2 left-0 h-[3px] w-full origin-left rounded-full bg-gradient-to-r from-cyan via-aqua to-transparent"
                />
              </span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.18 }}
              className="mt-7 max-w-xl text-[15px] leading-relaxed text-mist sm:text-base"
            >
              Aqua Cycle 3D is an interactive engineering simulation. Register a real greywater
              sample with your measured pH, TDS and turbidity, send it through a modelled
              eight-stage treatment plant in 3D, and see how a rule-based engine decides whether
              the water is suitable for your garden.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.28 }}
              className="mt-9 flex flex-wrap items-center gap-3"
            >
              <Link to="/register" className="btn-primary px-6 py-3.5">
                Start Simulation <ArrowRight size={16} />
              </Link>
              <a href="#process" className="btn-secondary px-6 py-3.5">
                <Waves size={16} /> Explore Technology
              </a>
            </motion.div>

            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.8, delay: 0.45 }}
              className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-3 text-[11px] text-mist/70"
            >
              {[
                "Measured values preserved",
                "No connected sensors",
                "Configurable assumptions",
              ].map((item) => (
                <span key={item} className="flex items-center gap-1.5">
                  <CheckCircle2 size={12} className="text-aqua" /> {item}
                </span>
              ))}
            </motion.div>
          </div>

          <motion.div
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 1, delay: 0.2 }}
            className="relative min-w-0"
          >
            <div className="relative w-full min-w-0 overflow-hidden rounded-[28px] border border-cyan/15 bg-gradient-to-b from-deep/60 to-transparent p-1">
              {webgl ? (
                <Suspense
                  fallback={
                    <div className="grid h-[460px] place-items-center text-xs text-mist">
                      Preparing the interactive globe…
                    </div>
                  }
                >
                  <HeroEarth height={470} />
                </Suspense>
              ) : (
                <div className="grid h-[460px] place-items-center rounded-[24px] border border-cyan/10 bg-gradient-to-br from-abyss to-deep">
                  <div className="max-w-[240px] text-center">
                    <Globe2 size={42} className="mx-auto mb-4 text-cyan/60" />
                    <p className="text-sm text-ice">A water-connected world</p>
                    <p className="mt-2 text-xs text-mist">
                      WebGL is unavailable here, so the rotating globe is shown as a static card.
                      Everything else works normally.
                    </p>
                  </div>
                </div>
              )}
            </div>

            <div className="pointer-events-none absolute -bottom-6 left-4 right-4 sm:left-10 sm:right-10">
              <div className="glass flex items-center justify-between gap-3 px-4 py-3">
                <div>
                  <p className="text-[9px] uppercase tracking-[0.18em] text-mist/60">Live model</p>
                  <p className="mt-0.5 font-display text-sm text-ice">8-stage pipeline</p>
                </div>
                <div className="h-8 w-px bg-white/10" />
                <div>
                  <p className="text-[9px] uppercase tracking-[0.18em] text-mist/60">Decision</p>
                  <p className="mt-0.5 font-display text-sm text-aqua">Explainable rules</p>
                </div>
                <div className="h-8 w-px bg-white/10" />
                <div className="hidden sm:block">
                  <p className="text-[9px] uppercase tracking-[0.18em] text-mist/60">Data</p>
                  <p className="mt-0.5 font-display text-sm text-cyan">Yours only</p>
                </div>
              </div>
            </div>
          </motion.div>
        </div>

        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-navy to-transparent" />
      </section>

      {/* STATS */}
      <section ref={statsRef} className="relative border-y border-white/[0.06] bg-abyss/40 py-10">
        <div className="container-page grid grid-cols-2 gap-6 lg:grid-cols-4">
          {STATS.map((stat, index) => (
            <div key={stat.label} className={index > 0 ? "lg:border-l lg:border-white/[0.08] lg:pl-6" : ""}>
              <p className="font-display text-3xl font-semibold text-ice sm:text-4xl">
                {statsInView ? <Counter value={stat.value} suffix={stat.suffix} /> : `0${stat.suffix}`}
              </p>
              <p className="mt-1.5 text-[12px] font-medium text-ice/80">{stat.label}</p>
              <p className="mt-0.5 text-[11px] text-mist/60">{stat.hint}</p>
            </div>
          ))}
        </div>
      </section>

      {/* OVERVIEW */}
      <section id="about" className="section-pad relative">
        <div className="container-page grid gap-12 lg:grid-cols-[0.85fr_1.15fr]">
          <Reveal>
            <p className="eyebrow mb-3">
              <span className="h-px w-8 bg-aqua/60" /> Project overview
            </p>
            <h2 className="font-display text-3xl font-semibold leading-tight sm:text-[42px]">
              A treatment plant you can <span className="text-gradient">interrogate</span>.
            </h2>
            <p className="mt-5 text-sm leading-relaxed">
              Household greywater carries soap, food residue, lint and dissolved solids. It is not
              sewage, but it is not irrigation water either. Aqua Cycle 3D turns that gap into a
              transparent engineering exercise: measure, model, evaluate, decide.
            </p>
            <p className="mt-3 text-sm leading-relaxed">
              The platform is deliberately explicit about its limits. Every post-treatment number is
              labelled simulated. Every assumption is configurable. Nothing claims laboratory
              validation.
            </p>
            <Link to="/register" className="btn-secondary mt-7">
              Create an account <ArrowUpRight size={15} />
            </Link>
          </Reveal>

          <div className="grid gap-4 sm:grid-cols-2">
            {BENEFITS.map((benefit, index) => (
              <Reveal key={benefit.title} delay={index * 0.06}>
                <div className="card h-full">
                  <span className="grid h-10 w-10 place-items-center rounded-xl border border-cyan/20 bg-cyan/[0.07] text-cyan">
                    <benefit.icon size={18} />
                  </span>
                  <h3 className="mt-4 font-display text-base font-semibold">{benefit.title}</h3>
                  <p className="mt-2 text-[13px] leading-relaxed">{benefit.body}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* PROCESS */}
      <section id="process" className="section-pad relative overflow-hidden">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan/30 to-transparent" />
        <div className="container-page">
          <Reveal>
            <div className="mx-auto max-w-2xl text-center">
              <p className="eyebrow justify-center">The pipeline</p>
              <h2 className="mt-3 font-display text-3xl font-semibold sm:text-[42px]">
                Eight stages. One <span className="text-gradient">measured sample</span>.
              </h2>
              <p className="mt-4 text-sm leading-relaxed">
                Each stage applies a documented calculation to the previous stage's output. The
                initial measured values are never modified — the simulation writes its own dataset.
              </p>
            </div>
          </Reveal>

          <div className="mt-12 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {STAGES.map((stage, index) => {
              const Icon = PROCESS_ICONS[stage.key] || Droplets;
              return (
                <Reveal key={stage.key} delay={(index % 4) * 0.05}>
                  <div className="group relative h-full overflow-hidden rounded-2xl border border-white/[0.08] bg-white/[0.025] p-5 transition hover:border-cyan/30 hover:bg-cyan/[0.04]">
                    <div className="flex items-start justify-between">
                      <span className="grid h-9 w-9 place-items-center rounded-lg border border-cyan/20 bg-cyan/[0.06] text-cyan transition group-hover:border-cyan/50">
                        <Icon size={16} />
                      </span>
                      <span className="font-mono text-[11px] text-mist/35">
                        {String(stage.order).padStart(2, "0")}
                      </span>
                    </div>
                    <h3 className="mt-4 font-display text-[14px] font-semibold text-ice">
                      {stage.name}
                    </h3>
                    <p className="mt-1.5 text-[12px] leading-relaxed text-mist/85">{stage.summary}</p>
                    <div className="mt-4 h-1 w-full overflow-hidden rounded-full bg-white/[0.06]">
                      <motion.div
                        initial={{ width: 0 }}
                        whileInView={{ width: `${(stage.order / 8) * 100}%` }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.9, delay: 0.1 }}
                        className="h-full rounded-full bg-gradient-to-r from-cyan to-aqua"
                      />
                    </div>
                  </div>
                </Reveal>
              );
            })}
          </div>

          <Reveal delay={0.1}>
            <div className="mt-8 flex flex-col items-start justify-between gap-4 rounded-2xl border border-cyan/15 bg-gradient-to-br from-cyan/[0.06] to-transparent p-6 sm:flex-row sm:items-center">
              <div className="flex items-start gap-4">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-aqua/25 bg-aqua/[0.08] text-aqua">
                  <Cpu size={20} />
                </span>
                <div>
                  <h3 className="font-display text-base font-semibold">
                    Open the full 3D treatment simulator
                  </h3>
                  <p className="mt-1 max-w-xl text-[13px] leading-relaxed">
                    Click any vessel to inspect its before-and-after readings, pause and resume the
                    water's journey, and watch the model's numbers change stage by stage.
                  </p>
                </div>
              </div>
              <Link to="/register" className="btn-primary shrink-0">
                Try it <ArrowRight size={15} />
              </Link>
            </div>
          </Reveal>
        </div>
      </section>

      {/* WORKFLOW */}
      <section id="workflow" className="section-pad border-y border-white/[0.06] bg-abyss/40">
        <div className="container-page grid gap-12 lg:grid-cols-[0.8fr_1.2fr]">
          <Reveal>
            <p className="eyebrow mb-3">Sample-first workflow</p>
            <h2 className="font-display text-3xl font-semibold leading-tight sm:text-[40px]">
              No invented readings.
            </h2>
            <p className="mt-5 text-sm leading-relaxed">
              The default path requires you to collect a real sample and measure it. A separate demo
              mode exists for evaluation, and every demo record is flagged in the database and in
              the interface.
            </p>
            <div className="mt-7 space-y-3">
              {SAMPLE_SOURCES.map((source) => (
                <div
                  key={source.name}
                  className="flex items-center justify-between gap-4 rounded-xl border border-white/[0.07] bg-white/[0.02] px-4 py-3"
                >
                  <div>
                    <p className="text-[13px] font-medium text-ice">{source.name}</p>
                    <p className="text-[11px] text-mist/60">{source.note}</p>
                  </div>
                  <div className="text-right font-mono text-[10px] text-mist/70">
                    <p>pH {source.ph}</p>
                    <p className="mt-0.5">{source.tds}</p>
                  </div>
                </div>
              ))}
            </div>
            <p className="mt-4 text-[11px] text-mist/50">
              Typical ranges shown for illustration only; always enter your own measured values.
            </p>
          </Reveal>

          <Reveal delay={0.1}>
            <div className="card p-6 sm:p-8">
              <p className="eyebrow mb-5">The demonstration path</p>
              <ol className="relative space-y-5 border-l border-cyan/20 pl-6">
                {[
                  ["Collect sample", "Draw greywater from a bathroom, basin, laundry or kitchen."],
                  ["Measure quality", "Record pH, TDS (ppm), turbidity (NTU) and volume with your own instruments."],
                  ["Register sample", "Save each sample separately with a unique ID and collection timestamp."],
                  ["Select sample", "Choose a registered sample; the backend loads its measured values."],
                  ["Start 3D simulation", "Watch the sample travel through the eight-stage plant."],
                  ["Analyse results", "Compare measured initial values with simulated outcomes."],
                  ["Irrigation decision", "The rule engine screens the water and checks soil moisture."],
                  ["Generate report", "Download a PDF with the full audit trail and disclaimer."],
                ].map(([title, body], index) => (
                  <li key={title} className="relative">
                    <span className="absolute -left-[31px] grid h-5 w-5 place-items-center rounded-full border border-cyan/40 bg-abyss font-mono text-[9px] text-cyan">
                      {index + 1}
                    </span>
                    <p className="text-[13px] font-medium text-ice">{title}</p>
                    <p className="mt-0.5 text-[12px] leading-relaxed text-mist/80">{body}</p>
                  </li>
                ))}
              </ol>
            </div>
          </Reveal>
        </div>
      </section>

      {/* IMPACT */}
      <section id="impact" className="section-pad">
        <div className="container-page">
          <Reveal>
            <div className="mx-auto max-w-2xl text-center">
              <p className="eyebrow justify-center">Environmental impact</p>
              <h2 className="mt-3 font-display text-3xl font-semibold sm:text-[42px]">
                Conservation you can <span className="text-gradient">account for</span>.
              </h2>
              <p className="mt-4 text-sm leading-relaxed">
                The analytics module tracks collected, processed, approved, applied and diverted
                water — with daily and monthly trends, treatment performance and downloadable
                session reports.
              </p>
            </div>
          </Reveal>

          <div className="mt-12 grid gap-4 md:grid-cols-3">
            {[
              {
                icon: Droplets,
                title: "Collected & processed",
                body: "Every sample's measured volume is recorded once, then the treated volume is modelled after stage losses.",
              },
              {
                icon: Sprout,
                title: "Reused & saved",
                body: "Freshwater savings only count when the irrigation simulator actually applies water — not when it is merely approved.",
              },
              {
                icon: Activity,
                title: "Diversion insight",
                body: "Batches that fail hard criteria are counted separately so the system never overstates benefit.",
              },
            ].map((item, index) => (
              <Reveal key={item.title} delay={index * 0.08}>
                <div className="card h-full">
                  <item.icon size={20} className="text-cyan" />
                  <h3 className="mt-4 font-display text-base font-semibold">{item.title}</h3>
                  <p className="mt-2 text-[13px] leading-relaxed">{item.body}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="pb-24">
        <div className="container-page">
          <Reveal>
            <div className="relative overflow-hidden rounded-3xl border border-cyan/20 bg-gradient-to-br from-deep via-navy to-abyss px-6 py-14 text-center sm:px-14">
              <div className="pointer-events-none absolute -left-20 -top-20 h-64 w-64 rounded-full bg-cyan/10 blur-[80px]" />
              <div className="pointer-events-none absolute -bottom-24 -right-10 h-64 w-64 rounded-full bg-aqua/10 blur-[80px]" />
              <span className="chip-aqua mb-5">
                <Sparkles size={11} /> Ready in a few minutes
              </span>
              <h2 className="mx-auto max-w-2xl font-display text-3xl font-semibold leading-tight sm:text-[44px]">
                Your first sample is the only input worth trusting.
              </h2>
              <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed">
                Register, log a measured greywater sample, and run the full pipeline. The model will
                tell you exactly what it calculated — and what it cannot prove.
              </p>
              <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                <Link to="/register" className="btn-primary px-7 py-3.5">
                  Create free account <ArrowRight size={16} />
                </Link>
                <Link to="/login" className="btn-ghost px-7 py-3.5">
                  Sign in
                </Link>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}
