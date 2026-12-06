import { motion } from "framer-motion";
import {
  ArrowRight,
  CheckCircle2,
  Droplets,
  Gauge,
  Info,
  Loader2,
  Play,
  RotateCcw,
  ShieldAlert,
  Sprout,
  Timer,
  Waves,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import EmptyState from "../components/EmptyState";
import ErrorPanel from "../components/ErrorPanel";
import PageLoader from "../components/Loader";
import PageHeader from "../components/PageHeader";
import SessionPicker from "../components/SessionPicker";
import { DecisionBadge, IrrigationBadge } from "../components/StatusBadge";
import { useToast } from "../context/ToastContext";
import useAsync from "../hooks/useAsync";
import useSessions from "../hooks/useSessions";
import { api } from "../lib/api";
import { IRRIGATION_STATUS } from "../lib/constants";
import { formatDateTime, formatLitres, formatNumber } from "../lib/format";
import IrrigationGarden from "../three/IrrigationGarden";
import LazyScene from "../three/LazyScene";

const DEFAULTS = { soil: 45, target: 75, area: 12, root: 300, efficiency: 0.9 };

export default function IrrigationPage() {
  const { sessions, loading, error, selectedId, select, reload } = useSessions("/app/irrigation");
  const { push } = useToast();
  const detail = useAsync(
    () => (selectedId ? api.simulations.get(selectedId) : Promise.resolve(null)),
    [selectedId]
  );
  const defaults = useAsync(() => api.irrigation.defaults(), []);

  const [params, setParams] = useState(DEFAULTS);
  const [calculation, setCalculation] = useState(null);
  const [previewing, setPreviewing] = useState(false);
  const [applying, setApplying] = useState(false);
  const [record, setRecord] = useState(null);
  const [dripActive, setDripActive] = useState(false);
  const dripTimer = useRef(null);

  useEffect(() => {
    if (!defaults.data) return;
    setParams((current) => ({
      ...current,
      target: defaults.data.default_soil_moisture_pct + 30,
      area: defaults.data.default_area_m2,
      root: defaults.data.default_root_depth_mm,
      efficiency: defaults.data.default_efficiency,
      soil: defaults.data.default_soil_moisture_pct,
    }));
  }, [defaults.data]);

  useEffect(() => {
    const data = detail.data;
    if (!data) return;
    setRecord(data.irrigation_records?.[0] || null);
    setDripActive(false);
    if (data.soil_moisture_pct != null) {
      setParams((current) => ({ ...current, soil: data.soil_moisture_pct }));
    }
  }, [detail.data?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const data = detail.data;
    if (!data) return undefined;
    let cancelled = false;
    const timer = setTimeout(async () => {
      setPreviewing(true);
      try {
        const response = await api.irrigation.simulate({
          session_id: data.id,
          soil_moisture_pct: Number(params.soil),
          target_moisture_pct: Number(params.target),
          area_m2: Number(params.area),
          root_depth_mm: Number(params.root),
          efficiency: Number(params.efficiency),
          apply: false,
        });
        if (!cancelled) setCalculation(response.calculation);
      } catch (caught) {
        if (!cancelled) push(caught.message, "error");
      } finally {
        if (!cancelled) setPreviewing(false);
      }
    }, 350);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [detail.data?.id, detail.data?.decision, params.soil, params.target, params.area, params.root, params.efficiency]);

  useEffect(
    () => () => {
      if (dripTimer.current) clearTimeout(dripTimer.current);
    },
    []
  );

  const update = (key) => (event) => setParams({ ...params, [key]: Number(event.target.value) });

  const applyIrrigation = async () => {
    const data = detail.data;
    if (!data) return;
    setApplying(true);
    try {
      const response = await api.irrigation.simulate({
        session_id: data.id,
        soil_moisture_pct: Number(params.soil),
        target_moisture_pct: Number(params.target),
        area_m2: Number(params.area),
        root_depth_mm: Number(params.root),
        efficiency: Number(params.efficiency),
        apply: true,
      });
      setCalculation(response.calculation);
      detail.setData(response.session);
      if (response.record) {
        setRecord(response.record);
        setDripActive(true);
        if (dripTimer.current) clearTimeout(dripTimer.current);
        dripTimer.current = setTimeout(() => setDripActive(false), 10000);
        push(`Irrigation simulated: ${formatNumber(response.record.applied_l, 1)} L applied.`, "success");
      } else {
        push(response.message || response.calculation.message, "info");
      }
    } catch (caught) {
      push(caught.message, "error");
    } finally {
      setApplying(false);
    }
  };

  const resetIrrigation = async () => {
    if (!detail.data) return;
    try {
      await api.irrigation.reset(detail.data.id);
      setRecord(null);
      setDripActive(false);
      push("Irrigation record reset for this session.", "success");
      detail.reload();
      reload();
    } catch (caught) {
      push(caught.message, "error");
    }
  };

  if (loading) return <PageLoader label="Loading irrigation sessions…" />;
  if (error) return <ErrorPanel message={error} onRetry={reload} />;

  if (!sessions.length) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Irrigation simulator"
          title="Water only where it is needed."
          description="Soil moisture, root-zone demand and treated-water availability are combined to calculate a drip irrigation requirement."
        />
        <EmptyState
          icon={Sprout}
          title="No treated water available"
          description="Run a treatment simulation to produce a reusable volume, then compute the garden's irrigation requirement."
          action={<Link to="/app/treatment" className="btn-primary btn-sm">Start simulation <ArrowRight size={13} /></Link>}
        />
      </div>
    );
  }

  const data = detail.data;
  const decision = data?.decision;
  const blocked = decision === "further_treatment" || decision === "diversion";
  const statusMeta = IRRIGATION_STATUS[calculation?.status] || IRRIGATION_STATUS.not_required;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Step 5 · Irrigation"
        title="Soil moisture & drip simulation."
        description="Adjust the garden state and the simulator calculates the gross irrigation requirement, then limits application to the water actually available."
      />

      <SessionPicker sessions={sessions} value={selectedId} onChange={select} label="Source session" />

      {detail.loading && <PageLoader label="Loading session…" />}
      {detail.error && <ErrorPanel message={detail.error} onRetry={detail.reload} />}

      {data && (
        <>
          {blocked && (
            <div className="flex items-start gap-3 rounded-xl border border-red-400/25 bg-red-500/[0.05] p-4">
              <ShieldAlert size={16} className="mt-0.5 shrink-0 text-red-300" />
              <div>
                <p className="text-[12px] font-medium text-red-200">
                  This session is not approved for irrigation.
                </p>
                <p className="mt-1 text-[11px] leading-relaxed text-mist">
                  The decision engine returned <span className="text-red-300">{data.decision_label}</span>.
                  The requirement below is provided for comparison only; no water can be applied in the
                  simulation.
                </p>
                <Link to={`/app/decision/${data.id}`} className="mt-2 inline-block text-[11px] text-cyan hover:underline">
                  Review the decision →
                </Link>
              </div>
            </div>
          )}

          <div className="grid gap-5 xl:grid-cols-[1.1fr_0.9fr]">
            <div className="space-y-4">
              <LazyScene minHeight={380} label="Growing the simulation garden…">
                <IrrigationGarden
                  moisture={Number(params.soil)}
                  flowing={dripActive && !blocked}
                  height={380}
                />
              </LazyScene>

              <div className="card">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="eyebrow">Garden state</p>
                    <h2 className="mt-1 font-display text-base font-semibold">Simulation controls</h2>
                  </div>
                  <span className="chip-muted">Simulated bed · 11 m²</span>
                </div>

                <div className="mt-5 space-y-5">
                  <div>
                    <div className="flex items-center justify-between">
                      <label htmlFor="soil" className="text-[11px] text-mist">Soil moisture</label>
                      <span className="font-mono text-[11px] text-aqua">{params.soil}%</span>
                    </div>
                    <input
                      id="soil"
                      type="range"
                      min="0"
                      max="100"
                      value={params.soil}
                      onChange={update("soil")}
                      className="mt-2 w-full"
                    />
                    <div className="mt-1 flex justify-between text-[9px] text-mist/45">
                      <span>Wilting point</span>
                      <span>Field capacity</span>
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    {[
                      ["target", "Target moisture (%)", 0, 100, 1],
                      ["area", "Bed area (m²)", 1, 500, 0.5],
                      ["root", "Root depth (mm)", 50, 1500, 10],
                      ["efficiency", "Drip efficiency (0–1)", 0.3, 1, 0.05],
                    ].map(([key, label, min, max, step]) => (
                      <div key={key}>
                        <label className="mb-1 block text-[10px] text-mist/70">{label}</label>
                        <input
                          type="number"
                          min={min}
                          max={max}
                          step={step}
                          value={params[key]}
                          onChange={update(key)}
                          className="field px-3 py-2 text-xs"
                        />
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-5 flex flex-wrap items-center gap-2">
                  <button
                    className="btn-primary"
                    onClick={applyIrrigation}
                    disabled={applying || Boolean(record) || blocked}
                  >
                    {applying ? <Loader2 size={14} className="animate-spin" /> : <Play size={14} />}
                    Run irrigation simulation
                  </button>
                  {record && (
                    <button className="btn-ghost" onClick={resetIrrigation}>
                      <RotateCcw size={14} /> Reset record
                    </button>
                  )}
                  <span className="ml-auto text-[10px] text-mist/50">
                    {previewing ? "Recalculating…" : "Live calculation"}
                  </span>
                </div>
                {record && (
                  <p className="mt-3 flex items-center gap-1.5 text-[10px] text-aqua">
                    <CheckCircle2 size={11} /> Applied {formatLitres(record.applied_l, 1)} on{" "}
                    {formatDateTime(record.created_at)} — one irrigation event per session.
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-4">
              <div className="card">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="eyebrow">Calculated requirement</p>
                    <h2 className="mt-1 font-display text-xl font-semibold">
                      {calculation ? formatLitres(calculation.requirement_l, 1) : "—"}
                    </h2>
                  </div>
                  <span className={statusMeta.chip}>{statusMeta.label}</span>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2.5">
                  {[
                    ["Deficit", `${formatNumber(calculation?.deficit_pct, 1)}%`],
                    ["Net demand", formatLitres(calculation?.net_requirement_l, 1)],
                    ["Available treated water", formatLitres(calculation?.available_l, 1)],
                    ["Applied", formatLitres(calculation?.applied_l, 1)],
                    ["Coverage", `${formatNumber(calculation?.coverage_pct, 0)}%`],
                    ["Run time (model)", `${formatNumber(calculation?.estimated_duration_min, 1)} min`],
                  ].map(([label, value]) => (
                    <div key={label} className="rounded-lg border border-white/[0.07] bg-abyss/40 px-3 py-2.5">
                      <p className="text-[9px] uppercase tracking-wider text-mist/50">{label}</p>
                      <p className="mt-0.5 font-mono text-[12px] text-ice">{value}</p>
                    </div>
                  ))}
                </div>

                <div className="mt-4">
                  <div className="mb-1 flex justify-between text-[10px] text-mist/60">
                    <span>Available vs required</span>
                    <span>
                      {formatNumber(calculation?.available_l, 1)} / {formatNumber(calculation?.requirement_l, 1)} L
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-white/[0.06]">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{
                        width: `${Math.min(100, ((calculation?.available_l || 0) / Math.max(1, calculation?.requirement_l || 1)) * 100)}%`,
                      }}
                      className="h-full rounded-full bg-gradient-to-r from-cyan to-aqua"
                    />
                  </div>
                </div>

                <div className="mt-4 flex items-start gap-2 rounded-lg border border-white/[0.08] bg-white/[0.03] p-3">
                  <Info size={12} className="mt-0.5 shrink-0 text-cyan" />
                  <p className="text-[10px] leading-relaxed text-mist/70">{calculation?.message}</p>
                </div>
              </div>

              <div className="card">
                <p className="eyebrow">Water source</p>
                <div className="mt-3 space-y-2 text-[11px]">
                  <Row label="Session" value={data.session_code} mono />
                  <Row label="Sample" value={data.sample_code} mono />
                  <Row label="Treated volume" value={formatLitres(data.final?.volume_l, 1)} />
                  <Row label="Decision" value={<DecisionBadge decision={data.decision} short />} />
                </div>
                <div className="mt-4 flex gap-2">
                  <Link to={`/app/decision/${data.id}`} className="btn-ghost btn-sm flex-1">
                    <ShieldAlert size={12} /> Decision
                  </Link>
                  <Link to={`/app/analytics`} className="btn-secondary btn-sm flex-1">
                    <Gauge size={12} /> Analytics
                  </Link>
                </div>
              </div>

              <div className="card">
                <p className="eyebrow">How the model works</p>
                <ol className="mt-3 space-y-2.5">
                  {[
                    ["Deficit", "(target moisture − current moisture) as a fraction of the root zone."],
                    ["Net demand", "Deficit × root depth × bed area; 1 mm over 1 m² equals 1 litre."],
                    ["Gross demand", "Net demand divided by the drip system's efficiency."],
                    ["Limit", "Application is capped by the treated water volume available."],
                  ].map(([title, body], index) => (
                    <li key={title} className="flex gap-2.5">
                      <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full border border-cyan/30 font-mono text-[9px] text-cyan">
                        {index + 1}
                      </span>
                      <div>
                        <p className="text-[11px] font-medium text-ice/85">{title}</p>
                        <p className="text-[10px] leading-relaxed text-mist/65">{body}</p>
                      </div>
                    </li>
                  ))}
                </ol>
                <p className="mt-3 border-t border-white/[0.06] pt-3 text-[10px] leading-relaxed text-mist/55">
                  Soil moisture and efficiency are user-set simulation inputs. No soil sensor is
                  connected, and the run time is an illustrative calculation.
                </p>
              </div>

              <div className="flex items-center gap-2 rounded-xl border border-cyan/15 bg-cyan/[0.04] px-3.5 py-2.5 text-[10px] text-mist/70">
                <Waves size={12} className="text-cyan" />
                Drip animation only runs when irrigation is actually applied in the simulation.
                <Timer size={12} className="ml-auto text-mist/40" />
                <Droplets size={12} className="text-mist/40" />
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function Row({ label, value, mono }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-white/[0.05] pb-2 last:border-0">
      <span className="text-mist">{label}</span>
      <span className={`text-ice/90 ${mono ? "font-mono" : ""}`}>{value}</span>
    </div>
  );
}
