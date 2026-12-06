import {
  ArrowRight,
  Beaker,
  BookOpen,
  Cpu,
  Droplets,
  FlaskConical,
  Globe2,
  GraduationCap,
  Leaf,
  Microscope,
  Recycle,
  ShieldAlert,
  Sprout,
  Waves,
} from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import SiteFooter from "../components/SiteFooter";
import SiteNav from "../components/SiteNav";
import useAsync from "../hooks/useAsync";
import { api } from "../lib/api";
import { SIMULATION_DISCLAIMER } from "../lib/constants";

const OBJECTIVES = [
  "Model the complete household greywater pathway from collection to irrigation reuse in software.",
  "Require measured initial quality values and preserve them immutably alongside simulated results.",
  "Implement a documented, deterministic, multi-stage treatment calculation with configurable assumptions.",
  "Provide a transparent rule-based irrigation suitability engine with explicit reasons and limitations.",
  "Simulate soil moisture demand and drip application against the treated volume actually available.",
  "Quantify collection, processing, reuse, diversion and freshwater savings for sustainability reporting.",
  "Deliver an accessible 3D visualisation that makes the process understandable without overselling it.",
];

const EXISTING = [
  {
    title: "Physical pre-treatment",
    body: "Screens, lint filters and grease traps remove gross solids and fats. These are the first line in almost every greywater system and are modelled as stage 2.",
  },
  {
    title: "Sedimentation & filtration",
    body: "Settling tanks, sand/gravel beds and membrane or cartridge filters reduce suspended solids. Sand and activated carbon are modelled as stages 3–5.",
  },
  {
    title: "Biological treatment",
    body: "Constructed wetlands, sequencing batch reactors and membrane bioreactors use microbial communities to oxidise organics. They are effective but land- and maintenance-intensive; they are not simulated here.",
  },
  {
    title: "Disinfection",
    body: "Chlorination, UV and ozone reduce microbial load. UV is represented as a calculated dose–response in stage 6, with a clear warning that it is not a pathogen test.",
  },
  {
    title: "Advanced polishing",
    body: "Reverse osmosis, advanced oxidation and granular activated carbon address dissolved salts and trace organics. Only adsorption is represented, at a coarse level.",
  },
];

export default function AboutPage() {
  const location = useLocation();
  const inApp = location.pathname.startsWith("/app");
  const config = useAsync(() => api.config.publicConfig(), []);

  const content = (
    <div className={inApp ? "space-y-10" : "pb-24 pt-28"}>
      <div className={inApp ? "" : "container-page"}>
        <section className="relative overflow-hidden rounded-3xl border border-cyan/15 bg-gradient-to-br from-deep/80 via-navy/70 to-abyss/80 px-6 py-12 sm:px-12">
          <div className="pointer-events-none absolute -left-16 -top-16 h-64 w-64 rounded-full bg-cyan/10 blur-[90px]" />
          <div className="pointer-events-none absolute -bottom-20 right-0 h-64 w-64 rounded-full bg-aqua/10 blur-[90px]" />
          <div className="relative max-w-3xl">
            <span className="chip-cyan mb-5">
              <GraduationCap size={11} /> Environmental science · Computer science · Full-stack engineering
            </span>
            <h1 className="font-display text-3xl font-semibold leading-tight sm:text-[46px]">
              About <span className="text-gradient">Aqua Cycle 3D</span>
            </h1>
            <p className="mt-5 text-sm leading-relaxed text-mist sm:text-base">
              A smart greywater treatment simulation and irrigation management system. This project
              exists to make a complex environmental engineering workflow inspectable: measured
              sample in, documented calculation through eight stages, transparent decision out.
            </p>
            <div className="mt-7 grid gap-3 sm:grid-cols-3">
              {[
                ["Project type", "Software simulation"],
                ["Treatment model", "8 deterministic stages"],
                ["Decision logic", "Rule-based, explainable"],
              ].map(([label, value]) => (
                <div key={label} className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3">
                  <p className="text-[9px] uppercase tracking-[0.16em] text-mist/55">{label}</p>
                  <p className="mt-1 text-[12px] text-ice">{value}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>

      <div className={`${inApp ? "" : "container-page"} space-y-10`}>
        <section className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="card">
            <p className="eyebrow">Foundation</p>
            <h2 className="mt-2 font-display text-2xl font-semibold">What is greywater?</h2>
            <p className="mt-3 text-sm leading-relaxed">
              Greywater is gently used domestic water from bathrooms, showers, hand-wash basins,
              laundry and — with more caution — kitchen sinks. It excludes toilet waste, which is
              classified as blackwater. Greywater typically carries soap, shampoo, skin cells, hair,
              lint, food residues, fats, oils and grease, along with dissolved salts and detergents.
            </p>
            <p className="mt-3 text-sm leading-relaxed">
              It is not sewage, but it is not clean water either. Its quality varies enormously with
              source, household products, plumbing and behaviour — which is exactly why a
              sample-first workflow matters. Kitchen greywater usually carries the heaviest organic
              and grease load; laundry water can be alkaline; bathroom water tends to have the
              lowest solids but significant soap content.
            </p>
            <div className="mt-5 grid grid-cols-2 gap-3">
              {[
                ["Bathroom", "Hair, soap, skin cells"],
                ["Wash basin", "Toothpaste, hand soap"],
                ["Laundry", "Detergent, lint, fibres"],
                ["Kitchen", "Fats, food solids, organics"],
              ].map(([source, note]) => (
                <div key={source} className="rounded-xl border border-white/[0.08] bg-white/[0.02] p-3">
                  <p className="text-[12px] font-medium text-ice">{source}</p>
                  <p className="mt-0.5 text-[10px] text-mist/65">{note}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-4">
            <div className="card">
              <span className="grid h-9 w-9 place-items-center rounded-lg border border-aqua/25 bg-aqua/[0.08] text-aqua">
                <Globe2 size={17} />
              </span>
              <h2 className="mt-3 font-display text-lg font-semibold">Why recycling matters</h2>
              <p className="mt-2 text-[13px] leading-relaxed">
                Freshwater is a finite, unevenly distributed resource. Treating and pumping mains
                water is energy-intensive, and irrigation typically consumes a large share of
                household outdoor demand in dry climates. Reusing greywater on site reduces
                potable-water demand, lowers the volume entering sewers or septic systems, and
                improves resilience during drought or supply disruption.
              </p>
              <p className="mt-2 text-[13px] leading-relaxed">
                It is not a licence to irrigate anything anywhere. Soils, crops, salinisation,
                groundwater depth, setback distances and local regulation all matter. This project
                models a narrow, explicit screening step — not a compliance decision.
              </p>
            </div>
            <div className="card border-amber-400/20 bg-amber-400/[0.04]">
              <p className="flex items-center gap-2 text-[11px] font-medium text-amber-300">
                <ShieldAlert size={13} /> Simulation-only project
              </p>
              <p className="mt-2 text-[11px] leading-relaxed text-mist/75">{SIMULATION_DISCLAIMER}</p>
            </div>
          </div>
        </section>

        <section>
          <div className="mb-5">
            <p className="eyebrow">State of the art</p>
            <h2 className="mt-2 font-display text-2xl font-semibold">Existing treatment approaches</h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed">
              Real greywater systems combine several of these families. Aqua Cycle 3D deliberately
              models a conventional physical–adsorption–UV train, because each step can be described
              with a compact, inspectable calculation.
            </p>
          </div>
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {EXISTING.map((item, index) => (
              <div key={item.title} className="card h-full">
                <div className="flex items-center justify-between">
                  <span className="grid h-8 w-8 place-items-center rounded-lg border border-cyan/20 bg-cyan/[0.06] text-cyan">
                    <Beaker size={15} />
                  </span>
                  <span className="font-mono text-[10px] text-mist/35">{String(index + 1).padStart(2, "0")}</span>
                </div>
                <h3 className="mt-3 font-display text-[14px] font-semibold">{item.title}</h3>
                <p className="mt-1.5 text-[12px] leading-relaxed text-mist/85">{item.body}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="grid gap-4 lg:grid-cols-2">
          <div className="card">
            <p className="eyebrow">Methodology</p>
            <h2 className="mt-2 font-display text-2xl font-semibold">Proposed approach</h2>
            <ol className="mt-4 space-y-3">
              {[
                ["Collect and measure", "A physical greywater sample is registered with source, volume, collection time, pH, TDS and turbidity."],
                ["Persist measured data", "Initial values are written as measured readings. They are never mutated by the simulator."],
                ["Run the model", "Eight stages apply turbidity, TDS, pH and volume equations in order; each stage records its arithmetic."],
                ["Compare", "Measured initial values are displayed side by side with simulated final values and stage-by-stage outputs."],
                ["Screen", "A rule engine applies configurable pH, TDS, turbidity and volume criteria, then checks soil moisture."],
                ["Irrigate", "A root-zone water balance computes the gross drip requirement and caps it by available treated water."],
                ["Report", "The session, assumptions, decision and estimated savings are exported as a PDF with a simulation disclaimer."],
              ].map(([title, body], index) => (
                <li key={title} className="flex gap-3">
                  <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full border border-cyan/30 font-mono text-[10px] text-cyan">
                    {index + 1}
                  </span>
                  <div>
                    <p className="text-[12px] font-medium text-ice">{title}</p>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-mist/75">{body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          <div className="space-y-4">
            <div className="card">
              <p className="eyebrow">Justification</p>
              <h2 className="mt-2 font-display text-2xl font-semibold">Research gap</h2>
              <p className="mt-3 text-[13px] leading-relaxed">
                Greywater reuse is well studied experimentally, but educational and demonstration
                tools often present treatment as a black box: fixed before/after numbers, no visible
                assumptions, and no separation between measurement and simulation. Decision tools
                frequently omit their reasons and overstate what simple physico-chemical parameters
                prove.
              </p>
              <p className="mt-2 text-[13px] leading-relaxed">
                This project addresses that gap by requiring measured inputs, exposing every stage
                equation, separating measured from simulated datasets, making all thresholds
                configurable, and pairing every decision with reasons and limitations — inside an
                integrated 3D, full-stack platform.
              </p>
            </div>
            <div className="card">
              <p className="eyebrow">Targets</p>
              <h2 className="mt-2 font-display text-2xl font-semibold">Objectives</h2>
              <ul className="mt-3 space-y-2">
                {OBJECTIVES.map((objective) => (
                  <li key={objective} className="flex gap-2.5">
                    <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-aqua" />
                    <p className="text-[12px] leading-relaxed text-mist">{objective}</p>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section className="grid gap-4 md:grid-cols-3">
          {[
            {
              icon: Recycle,
              title: "Expected outcomes",
              items: [
                "A reproducible full-stack simulation platform",
                "Traceable measured-to-simulated datasets",
                "Explainable irrigation decisions",
                "Downloadable session reports",
              ],
            },
            {
              icon: Cpu,
              title: "Technical delivery",
              items: [
                "React, Vite, Tailwind, Three.js and R3F",
                "FastAPI, SQLAlchemy and SQLite",
                "JWT sessions and PBKDF2 password hashing",
                "Deterministic Python simulation engine",
              ],
            },
            {
              icon: Leaf,
              title: "Learning outcomes",
              items: [
                "Water-quality parameter relationships",
                "Treatment train reasoning",
                "Irrigation water balance",
                "Honest communication of model limits",
              ],
            },
          ].map((block) => (
            <div key={block.title} className="card">
              <block.icon size={18} className="text-cyan" />
              <h2 className="mt-3 font-display text-base font-semibold">{block.title}</h2>
              <ul className="mt-2.5 space-y-1.5">
                {block.items.map((item) => (
                  <li key={item} className="flex gap-2 text-[11px] leading-relaxed text-mist">
                    <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-cyan/60" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </section>

        {config.data?.stages && (
          <section className="card">
            <p className="eyebrow">Transparency</p>
            <h2 className="mt-2 font-display text-2xl font-semibold">Model configuration</h2>
            <p className="mt-2 text-[12px] leading-relaxed text-mist">
              Stage definitions are loaded from a single JSON configuration file. The version shown
              here is stored with every session so a report can be traced to the assumptions used.
            </p>
            <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
              {config.data.stages.map((stage) => (
                <div key={stage.key} className="rounded-xl border border-white/[0.08] bg-white/[0.02] p-3">
                  <p className="font-mono text-[10px] text-mist/40">{String(stage.order).padStart(2, "0")}</p>
                  <p className="mt-1 text-[11px] text-ice/85">{stage.name}</p>
                </div>
              ))}
            </div>
            <p className="mt-4 text-[10px] leading-relaxed text-mist/55">
              Model version {config.data.model_version} · {config.data.disciplinary_note}
            </p>
          </section>
        )}

        <section className="grid gap-4 lg:grid-cols-[1.15fr_0.85fr]">
          <div className="card border-amber-400/20 bg-amber-400/[0.03]">
            <p className="flex items-center gap-2 text-[11px] font-medium text-amber-300">
              <Microscope size={13} /> Software simulation limitations
            </p>
            <ul className="mt-3 space-y-2 text-[12px] leading-relaxed text-mist/80">
              {[
                "No physical treatment occurs and no sensors are connected. All final readings are calculated.",
                "Stage removal efficiencies, pH buffering and UV dose-response are modelling assumptions that were not calibrated or experimentally validated in this project.",
                "Only pH, TDS and turbidity are considered. Microbial indicators, BOD/COD, surfactants, heavy metals, nutrients and trace organics are outside scope.",
                "The UV log-reduction figure is a calculation from an assumed dose; it is not evidence that pathogens were inactivated.",
                "The model excludes hydraulic residence time, temperature, fouling, maintenance intervals, storage degradation and soil salinity dynamics.",
                "The irrigation model is a simple root-zone deficit calculation with a user-set efficiency; it is not an agronomic irrigation schedule.",
                "The platform does not assess regulatory compliance, groundwater protection or crop-specific health risk.",
              ].map((item) => (
                <li key={item} className="flex gap-2.5">
                  <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-amber-300/70" />
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <div className="card">
            <p className="flex items-center gap-2 text-[11px] font-medium text-cyan">
              <BookOpen size={13} /> Technical references
            </p>
            <ul className="mt-3 space-y-2.5 text-[11px] leading-relaxed text-mist/75">
              <li>WHO (2006). Guidelines for the Safe Use of Wastewater, Excreta and Greywater — Volume 4: Excreta and greywater use in agriculture.</li>
              <li>US EPA (2012). Guidelines for Water Reuse (EPA/600/R-12/618).</li>
              <li>FAO (1985). Water Quality for Agriculture — Irrigation and Drainage Paper 29 (Ayers &amp; Westcot).</li>
              <li>ISO 16075: Guidelines for treated wastewater use for irrigation projects.</li>
              <li>WHO (2017). Guidelines for Drinking-water Quality, 4th edition — for parameter context only.</li>
            </ul>
            <p className="mt-3 border-t border-white/[0.07] pt-3 text-[10px] leading-relaxed text-mist/50">
              Thresholds are configurable engineering criteria informed by these sources. Their
              presence does not imply that any simulated result meets them in the field.
            </p>
          </div>
        </section>

        <section className="relative overflow-hidden rounded-3xl border border-cyan/20 bg-gradient-to-br from-deep via-navy to-abyss px-6 py-10 text-center sm:px-12">
          <div className="pointer-events-none absolute -left-16 top-0 h-48 w-48 rounded-full bg-cyan/10 blur-[70px]" />
          <Waves size={26} className="mx-auto text-cyan/70" />
          <h2 className="mt-3 font-display text-2xl font-semibold">Measure something real.</h2>
          <p className="mx-auto mt-2 max-w-lg text-[13px] leading-relaxed text-mist">
            The platform is only as meaningful as the sample you feed it. Collect, measure, register —
            then let the model show its work.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            <Link to={inApp ? "/app/samples" : "/register"} className="btn-primary btn-sm">
              <FlaskConical size={13} /> Register a sample <ArrowRight size={13} />
            </Link>
            <Link to={inApp ? "/app/dashboard" : "/login"} className="btn-ghost btn-sm">
              <Droplets size={13} /> Open the dashboard
            </Link>
          </div>
        </section>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.07] pt-5 text-[10px] text-mist/45">
          <p className="flex items-center gap-1.5">
            <Sprout size={11} /> Aqua Cycle 3D · smart greywater treatment simulation
          </p>
          <p className="flex items-center gap-1.5">
            <FlaskConical size={11} /> Built for learning, not certification
          </p>
        </div>
      </div>
    </div>
  );

  if (inApp) return content;

  return (
    <div>
      <SiteNav />
      {content}
      <SiteFooter />
    </div>
  );
}
