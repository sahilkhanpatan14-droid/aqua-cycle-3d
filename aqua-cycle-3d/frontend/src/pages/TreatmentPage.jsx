import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  CheckCircle2,
  Download,
  FileText,
  FlaskConical,
  Gauge,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Waves,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import EmptyState from "../components/EmptyState";
import ErrorPanel from "../components/ErrorPanel";
import PageHeader from "../components/PageHeader";
import PageLoader from "../components/Loader";
import { DataBadge, DecisionBadge } from "../components/StatusBadge";
import { useToast } from "../context/ToastContext";
import useAsync from "../hooks/useAsync";
import { api, downloadBlob } from "../lib/api";
import { STAGES } from "../lib/constants";
import { formatDate, formatDateTime, formatLitres, formatNumber } from "../lib/format";
import TreatmentPlantScene from "../three/TreatmentPlantScene";
import LazyScene from "../three/LazyScene";

const STAGE_MS = 1800;

export default function TreatmentPage() {
  const { sessionId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { push } = useToast();

  const session = useAsync(
    () => (sessionId ? api.simulations.get(sessionId) : Promise.resolve(null)),
    [sessionId]
  );
  const samples = useAsync(() => api.samples.list(), []);
  const sessions = useAsync(() => api.simulations.list({ limit: 20 }), []);

  const [playhead, setPlayhead] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [manualKey, setManualKey] = useState(null);
  const [startingId, setStartingId] = useState(null);
  const [downloading, setDownloading] = useState(false);
  const completedRef = useRef(false);
  const autoplayRef = useRef(false);
  const playheadRef = useRef(0);
  playheadRef.current = playhead;

  const data = session.data;
  const completed = playhead >= 8;
  const currentIndex = Math.min(7, Math.floor(playhead));
  const currentStage = STAGES[currentIndex];
  const timelineProgress = Math.min(100, (playhead / 8) * 100);

  useEffect(() => {
    setPlayhead(0);
    setPlaying(false);
    setManualKey(null);
    completedRef.current = false;
    autoplayRef.current = false;
  }, [sessionId]);

  useEffect(() => {
    if (!data || searchParams.get("autoplay") !== "1" || autoplayRef.current) return;
    autoplayRef.current = true;
    setPlayhead(0);
    setPlaying(true);
  }, [data, searchParams]);

  useEffect(() => {
    if (!playing) return undefined;
    const interval = setInterval(() => {
      setPlayhead((value) => Math.min(8, value + 1000 / (STAGE_MS * 16.5)));
    }, 60);
    return () => clearInterval(interval);
  }, [playing]);

  useEffect(() => {
    if (playhead < 8 || completedRef.current) return;
    completedRef.current = true;
    setPlaying(false);
    if (sessionId) {
      api.simulations.progress(sessionId, {
        status: "completed",
        current_stage: "storage",
        progress: 100,
      }).catch(() => {});
    }
  }, [playhead, sessionId]);

  const persist = (status) => {
    if (!sessionId) return;
    api.simulations
      .progress(sessionId, {
        status,
        current_stage: STAGES[Math.min(7, Math.floor(playheadRef.current))].key,
        progress: Math.min(100, (playheadRef.current / 8) * 100),
      })
      .catch(() => {});
  };

  const togglePlay = () => {
    if (completed) {
      setPlayhead(0);
      completedRef.current = false;
      setManualKey(null);
      setPlaying(true);
      persist("running");
      return;
    }
    if (playing) {
      setPlaying(false);
      persist("paused");
    } else {
      setPlaying(true);
      persist("running");
    }
  };

  const resetPlayback = () => {
    setPlaying(false);
    setPlayhead(0);
    setManualKey(null);
    completedRef.current = false;
    persist("paused");
  };

  const startSimulation = async (sample) => {
    setStartingId(sample.id);
    try {
      const created = await api.simulations.start(sample.id);
      navigate(`/app/treatment/${created.id}?autoplay=1`);
    } catch (caught) {
      push(caught.message, "error");
    } finally {
      setStartingId(null);
    }
  };

  const downloadReport = async () => {
    if (!data) return;
    setDownloading(true);
    try {
      const { blob, filename } = await api.simulations.report(data.id);
      downloadBlob(blob, filename);
      push("Report generated from this simulation session.", "success");
    } catch (caught) {
      push(caught.message, "error");
    } finally {
      setDownloading(false);
    }
  };

  const stageResult = useMemo(() => {
    if (!data?.stages) return null;
    const key = manualKey || currentStage?.key;
    const index = data.stages.findIndex((stage) => stage.key === key);
    if (index === -1) return null;
    const stage = data.stages[index];
    const before =
      index === 0
        ? {
            ph: data.initial.ph,
            tds_ppm: data.initial.tds_ppm,
            turbidity_ntu: data.initial.turbidity_ntu,
            volume_l: data.initial.volume_l,
          }
        : {
            ph: data.stages[index - 1].ph,
            tds_ppm: data.stages[index - 1].tds_ppm,
            turbidity_ntu: data.stages[index - 1].turbidity_ntu,
            volume_l: data.stages[index - 1].volume_l,
          };
    return { ...stage, before, meta: STAGES[index] };
  }, [data, manualKey, currentStage]);

  if (session.loading && sessionId) return <PageLoader label="Loading treatment session…" />;
  if (session.error) return <ErrorPanel message={session.error} onRetry={session.reload} />;

  if (!sessionId || !data) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Step 2 · Treatment plant"
          title="Start with a registered sample."
          description="Select a measured sample below. Its stored initial readings are passed to the backend treatment engine; nothing is randomised."
          actions={
            <Link to="/app/samples" className="btn-primary btn-sm">
              <FlaskConical size={14} /> Sample registry
            </Link>
          }
        />

        <div className="rounded-xl border border-cyan/20 bg-cyan/[0.04] p-4 text-[11px] leading-relaxed text-mist">
          <strong className="font-medium text-ice">Simulation only.</strong> The 3D vessels visualise a
          mathematical model. No water is physically treated, and the treatment efficiencies are
          configurable assumptions.
        </div>

        {samples.loading ? (
          <PageLoader label="Loading your samples…" />
        ) : (samples.data || []).length === 0 ? (
          <EmptyState
            icon={FlaskConical}
            title="No registered samples yet"
            description="Register a measured greywater sample first, then start the 3D simulation."
            action={
              <Link to="/app/samples" className="btn-primary btn-sm">
                Register a sample <ArrowRight size={13} />
              </Link>
            }
          />
        ) : (
          <div>
            <h2 className="mb-3 font-display text-lg font-semibold">Choose a sample to treat</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {(samples.data || []).map((sample) => (
                <div key={sample.id} className="card flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-mono text-xs text-ice">{sample.sample_code}</p>
                      {sample.is_demo ? (
                        <span className="chip border-amber-400/25 bg-amber-400/10 text-amber-300">Demo</span>
                      ) : (
                        <DataBadge />
                      )}
                    </div>
                    <p className="mt-2 text-sm font-medium text-ice">
                      {sample.source} · {formatLitres(sample.volume_l, 1)}
                    </p>
                    <p className="mt-1 text-[11px] text-mist">
                      pH {formatNumber(sample.ph, 2)} · TDS {formatNumber(sample.tds_ppm)} ppm ·
                      Turbidity {formatNumber(sample.turbidity_ntu, 1)} NTU
                    </p>
                    <p className="mt-1 text-[10px] text-mist/50">
                      Collected {formatDateTime(sample.collected_at)}
                    </p>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    {sample.latest_session_id ? (
                      <Link to={`/app/treatment/${sample.latest_session_id}`} className="text-[11px] text-cyan hover:underline">
                        Open last session
                      </Link>
                    ) : (
                      <span className="text-[10px] text-mist/40">No session yet</span>
                    )}
                    <button
                      className="btn-primary btn-sm"
                      onClick={() => startSimulation(sample)}
                      disabled={startingId === sample.id}
                    >
                      {startingId === sample.id ? <Loader2 size={12} className="animate-spin" /> : <Play size={12} />}
                      Start 3D simulation
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {(sessions.data || []).length > 0 && (
          <div className="card">
            <p className="eyebrow">Recent sessions</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {(sessions.data || []).slice(0, 6).map((item) => (
                <Link
                  key={item.id}
                  to={`/app/treatment/${item.id}`}
                  className="rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 text-[11px] text-mist transition hover:border-cyan/40 hover:text-cyan"
                >
                  {item.session_code} · {item.source}
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  const final = data.final;
  const initial = data.initial;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="3D treatment simulator"
        title={data.session_code}
        description={`${data.source} · ${formatLitres(data.sample_volume_l, 1)} measured sample · ${formatDateTime(data.started_at)}`}
        actions={
          <>
            <button className="btn-ghost btn-sm" onClick={downloadReport} disabled={downloading}>
              {downloading ? <Loader2 size={13} className="animate-spin" /> : <Download size={13} />} PDF report
            </button>
            <Link to="/app/samples" className="btn-secondary btn-sm">
              <PlusIcon /> New sample
            </Link>
          </>
        }
        meta={
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <DecisionBadge decision={data.decision} short />
            <span className="chip-muted">{data.stages.length} stages modelled</span>
            <span className="chip-muted">Model v{data.assumptions_version}</span>
            {data.is_demo && (
              <span className="chip border-amber-400/25 bg-amber-400/10 text-amber-300">Demo sample</span>
            )}
            <Link to={`/app/quality/${data.id}`} className="text-[11px] text-cyan hover:underline">
              Quality analysis →
            </Link>
          </div>
        }
      />

      <div className="grid gap-5 xl:grid-cols-[1.55fr_1fr]">
        <div className="space-y-4">
          <LazyScene minHeight={460} label="Compiling the treatment plant…">
            <TreatmentPlantScene
              currentStage={currentStage.key}
              status={completed ? "completed" : playing ? "running" : playhead > 0 ? "paused" : "idle"}
              completed={completed}
              selectedKey={manualKey}
              onSelect={(key) => setManualKey(key)}
              height={460}
            />
          </LazyScene>

          <div className="card">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button className="btn-primary btn-sm" onClick={togglePlay}>
                  {completed ? (
                    <>
                      <RotateCcw size={13} /> Replay journey
                    </>
                  ) : playing ? (
                    <>
                      <Pause size={13} /> Pause
                    </>
                  ) : (
                    <>
                      <Play size={13} /> {playhead > 0 ? "Resume" : "Start treatment"}
                    </>
                  )}
                </button>
                <button className="btn-ghost btn-sm" onClick={resetPlayback}>
                  <RotateCcw size={13} /> Reset
                </button>
                <span className="hidden text-[10px] text-mist/50 sm:inline">
                  {playing ? "Water is moving…" : "Playback is paused"}
                </span>
              </div>
              <div className="text-right">
                <p className="font-mono text-[11px] text-ice">{Math.round(timelineProgress)}%</p>
                <p className="text-[10px] text-mist/60">
                  {completed ? "Treatment complete" : currentStage.name}
                </p>
              </div>
            </div>

            <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
              <motion.div
                className="h-full rounded-full bg-gradient-to-r from-cyan to-aqua"
                animate={{ width: `${timelineProgress}%` }}
                transition={{ duration: 0.2 }}
                style={{ boxShadow: "0 0 14px rgba(0,217,255,0.6)" }}
              />
            </div>

            <div className="mt-4 grid grid-cols-4 gap-1.5 sm:grid-cols-8">
              {STAGES.map((stage, index) => {
                const active = index === currentIndex && !completed;
                const done = completed || playhead > index + 1;
                return (
                  <button
                    key={stage.key}
                    onClick={() => setManualKey(stage.key)}
                    className={`rounded-lg border px-1.5 py-1.5 text-[9px] leading-tight transition ${
                      active
                        ? "border-cyan/50 bg-cyan/15 text-ice"
                        : done
                          ? "border-aqua/25 bg-aqua/[0.05] text-aqua/80"
                          : "border-white/10 bg-white/[0.02] text-mist/60 hover:border-cyan/25"
                    }`}
                    title={stage.name}
                  >
                    <span className="block font-mono opacity-60">{String(stage.order).padStart(2, "0")}</span>
                    {stage.short}
                  </button>
                );
              })}
            </div>
          </div>

          <AnimatePresence>
            {completed && (
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                className="card border-aqua/25 bg-aqua/[0.04]"
              >
                <div className="flex items-start gap-3">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-aqua/30 bg-aqua/10 text-aqua">
                    <CheckCircle2 size={17} />
                  </span>
                  <div className="flex-1">
                    <h3 className="font-display text-base font-semibold">Treatment journey complete</h3>
                    <p className="mt-1 text-[12px] leading-relaxed text-mist">
                      The model reduced turbidity by{" "}
                      <span className="text-aqua">{formatNumber(data.turbidity_removal_pct, 1)}%</span> and TDS by{" "}
                      <span className="text-cyan">{formatNumber(data.tds_removal_pct, 1)}%</span>. Final simulated
                      volume is {formatLitres(final.volume_l, 1)} from {formatLitres(initial.volume_l, 1)} measured.
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Link to={`/app/quality/${data.id}`} className="btn-secondary btn-sm">
                        <Gauge size={12} /> Quality analysis
                      </Link>
                      <Link to={`/app/decision/${data.id}`} className="btn-secondary btn-sm">
                        Decision engine
                      </Link>
                      <Link to={`/app/irrigation/${data.id}`} className="btn-secondary btn-sm">
                        Irrigation
                      </Link>
                      <button className="btn-ghost btn-sm" onClick={downloadReport}>
                        <FileText size={12} /> Download report
                      </button>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="card">
            <div className="flex items-center justify-between">
              <div>
                <p className="eyebrow">Before and after</p>
                <h3 className="mt-1 font-display text-base font-semibold">Measured vs simulated</h3>
              </div>
              <div className="flex items-center gap-1.5">
                <DataBadge />
                <DataBadge simulated />
              </div>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              {[
                ["pH", initial.ph, final.ph, 2, ""],
                ["TDS", initial.tds_ppm, final.tds_ppm, 0, "ppm"],
                ["Turbidity", initial.turbidity_ntu, final.turbidity_ntu, 1, "NTU"],
              ].map(([label, start, end, digits, unit]) => (
                <div key={label} className="rounded-xl border border-white/[0.07] bg-abyss/40 p-3.5">
                  <p className="text-[10px] uppercase tracking-wider text-mist/60">{label}</p>
                  <p className="mt-2 font-mono text-sm text-ice/80">
                    {formatNumber(start, digits)}
                    <span className="mx-1.5 text-mist/40">→</span>
                    <span className="text-aqua">{formatNumber(end, digits)}</span>
                    <span className="ml-1 text-[10px] text-mist/50">{unit}</span>
                  </p>
                  <p className="mt-2 text-[10px] text-mist/55">
                    {start ? `${(((end - start) / start) * 100).toFixed(1)}% change` : "—"}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <div className="card">
            <p className="eyebrow">Stage inspector</p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {STAGES.map((stage) => (
                <button
                  key={stage.key}
                  onClick={() => setManualKey(stage.key)}
                  className={`chip ${
                    (manualKey || currentStage.key) === stage.key
                      ? "border-cyan/40 bg-cyan/10 text-cyan"
                      : "border-white/10 bg-white/[0.03] text-mist"
                  }`}
                >
                  {String(stage.order).padStart(2, "0")}
                </button>
              ))}
            </div>

            {stageResult && (
              <div className="mt-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-display text-base font-semibold text-ice">{stageResult.name}</h3>
                    <p className="mt-1 text-[11px] leading-relaxed text-mist/80">{stageResult.meta.summary}</p>
                  </div>
                  <span className="chip-muted shrink-0">#{stageResult.order}</span>
                </div>

                <div className="mt-4 space-y-2.5">
                  {[
                    ["pH", stageResult.before.ph, stageResult.ph, 2, ""],
                    ["TDS", stageResult.before.tds_ppm, stageResult.tds_ppm, 0, "ppm"],
                    ["Turbidity", stageResult.before.turbidity_ntu, stageResult.turbidity_ntu, 1, "NTU"],
                    ["Volume", stageResult.before.volume_l, stageResult.volume_l, 1, "L"],
                  ].map(([label, before, after, digits, unit]) => (
                    <div key={label} className="flex items-center justify-between gap-2 rounded-lg bg-white/[0.025] px-3 py-2">
                      <span className="text-[11px] text-mist">{label}</span>
                      <span className="font-mono text-[11px] text-ice/85">
                        {formatNumber(before, digits)}
                        <span className="mx-1 text-mist/40">→</span>
                        <span className="text-aqua">{formatNumber(after, digits)}</span>
                        <span className="ml-1 text-[9px] text-mist/50">{unit}</span>
                      </span>
                    </div>
                  ))}
                </div>

                {stageResult.log_reduction != null && (
                  <div className="mt-3 rounded-lg border border-violet-400/25 bg-violet-400/[0.06] p-3">
                    <p className="text-[10px] uppercase tracking-wider text-violet-300">Simulated disinfection</p>
                    <p className="mt-1 font-mono text-sm text-ice">
                      {formatNumber(stageResult.log_reduction, 2)} log₁₀ reduction
                    </p>
                    <p className="mt-1 text-[10px] leading-relaxed text-mist/60">
                      Calculated from an assumed UV dose. Not a pathogen measurement.
                    </p>
                  </div>
                )}

                <div className="mt-3 rounded-lg border border-white/[0.08] bg-abyss/50 p-3">
                  <p className="text-[10px] uppercase tracking-wider text-mist/50">Model calculation</p>
                  <p className="mt-1.5 font-mono text-[10px] leading-relaxed text-cyan/80">
                    {stageResult.detail}
                  </p>
                </div>
              </div>
            )}
          </div>

          <div className="card">
            <p className="eyebrow">Session output</p>
            <div className="mt-3 space-y-2">
              {[
                ["Turbidity removed", `${formatNumber(data.turbidity_removal_pct, 1)}%`],
                ["TDS removed", `${formatNumber(data.tds_removal_pct, 1)}%`],
                ["Final volume", formatLitres(final.volume_l, 1)],
                ["Approved reuse", formatLitres(data.water_reused_l, 1)],
                ["Diverted volume", formatLitres(data.water_diverted_l, 1)],
              ].map(([label, value]) => (
                <div key={label} className="flex items-center justify-between border-b border-white/[0.05] pb-2 last:border-0">
                  <span className="text-[11px] text-mist">{label}</span>
                  <span className="font-mono text-[11px] text-ice">{value}</span>
                </div>
              ))}
            </div>
            <div className="mt-4 flex items-start gap-2 rounded-lg border border-amber-400/20 bg-amber-400/[0.05] p-3">
              <Sparkles size={12} className="mt-0.5 shrink-0 text-amber-300" />
              <p className="text-[10px] leading-relaxed text-amber-100/70">
                Stage efficiencies are documented assumptions (model v{data.assumptions_version}), not
                validated treatment performance.
              </p>
            </div>
            <Link
              to={`/app/decision/${data.id}`}
              className="btn-secondary mt-4 w-full text-xs"
            >
              Continue to decision <ArrowRight size={13} />
            </Link>
          </div>

          <div className="card">
            <p className="eyebrow">Sample provenance</p>
            <div className="mt-3 space-y-2 text-[11px]">
              <Row label="Sample ID" value={data.sample_code} mono />
              <Row label="Source" value={data.source} />
              <Row label="Collected" value={formatDate(data.initial ? data.started_at : null)} />
              <Row label="Session" value={data.session_code} mono />
              <Row label="Model" value={`v${data.assumptions_version}`} />
            </div>
            <p className="mt-3 border-t border-white/[0.06] pt-3 text-[10px] leading-relaxed text-mist/55">
              {data.disclaimer}
            </p>
          </div>

          <div className="card">
            <p className="eyebrow">Other sessions</p>
            <div className="mt-3 space-y-1.5">
              {(sessions.data || []).slice(0, 4).filter((item) => item.id !== data.id).map((item) => (
                <Link
                  key={item.id}
                  to={`/app/treatment/${item.id}`}
                  className="flex items-center justify-between rounded-lg border border-white/[0.07] bg-white/[0.02] px-3 py-2 text-[11px] text-mist transition hover:border-cyan/25 hover:text-cyan"
                >
                  <span>{item.session_code}</span>
                  <span className="text-[10px] text-mist/50">{item.source}</span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Row({ label, value, mono }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-mist">{label}</span>
      <span className={`text-ice/90 ${mono ? "font-mono" : ""}`}>{value}</span>
    </div>
  );
}

function PlusIcon() {
  return <Waves size={13} />;
}
