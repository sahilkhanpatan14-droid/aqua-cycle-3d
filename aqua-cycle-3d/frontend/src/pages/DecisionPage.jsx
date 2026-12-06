import { motion } from "framer-motion";
import {
  ArrowRight,
  CheckCircle2,
  CircleSlash,
  Droplets,
  Info,
  Loader2,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Sprout,
  XCircle,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import EmptyState from "../components/EmptyState";
import ErrorPanel from "../components/ErrorPanel";
import PageLoader from "../components/Loader";
import PageHeader from "../components/PageHeader";
import SessionPicker from "../components/SessionPicker";
import { DecisionBadge } from "../components/StatusBadge";
import { useToast } from "../context/ToastContext";
import useAsync from "../hooks/useAsync";
import useSessions from "../hooks/useSessions";
import { api } from "../lib/api";
import { DECISION_META } from "../lib/constants";
import { formatNumber } from "../lib/format";

export default function DecisionPage() {
  const { sessions, loading, error, selectedId, select, reload } = useSessions("/app/decision");
  const { push } = useToast();
  const detail = useAsync(
    () => (selectedId ? api.simulations.get(selectedId) : Promise.resolve(null)),
    [selectedId]
  );
  const [moisture, setMoisture] = useState(45);
  const [evaluating, setEvaluating] = useState(false);

  useEffect(() => {
    if (detail.data?.soil_moisture_pct != null) setMoisture(detail.data.soil_moisture_pct);
  }, [detail.data?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (loading) return <PageLoader label="Loading decision records…" />;
  if (error) return <ErrorPanel message={error} onRetry={reload} />;

  if (!sessions.length) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Decision engine"
          title="Rules, reasons, next actions."
          description="The backend applies your configured criteria to the simulated final quality and the current soil moisture."
        />
        <EmptyState
          icon={ShieldCheck}
          title="No sessions to evaluate"
          description="Run a treatment simulation first; the decision engine needs the modelled final quality."
          action={<Link to="/app/treatment" className="btn-primary btn-sm">Start simulation <ArrowRight size={13} /></Link>}
        />
      </div>
    );
  }

  const data = detail.data;
  const decision = data?.decision_detail;
  const meta = DECISION_META[data?.decision] || DECISION_META.further_treatment;

  const evaluate = async () => {
    if (!data) return;
    setEvaluating(true);
    try {
      const result = await api.simulations.decide(data.id, Number(moisture));
      detail.setData({
        ...data,
        decision: result.decision,
        decision_label: result.label,
        decision_detail: result,
        soil_moisture_pct: result.soil_moisture_pct,
        water_reused_l: result.permitted ? data.final.volume_l : 0,
        water_diverted_l: result.decision === "diversion" ? data.final.volume_l : 0,
      });
      push(`Decision updated: ${result.label}.`, "success");
      reload();
    } catch (caught) {
      push(caught.message, "error");
    } finally {
      setEvaluating(false);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Step 4 · Screening"
        title="Automated decision engine."
        description="A transparent rule set combines simulated water quality with soil moisture. Every result explains which parameters passed, which failed and what to do next."
      />

      <SessionPicker sessions={sessions} value={selectedId} onChange={select} label="Evaluate session" />

      {detail.loading && <PageLoader label="Evaluating session…" />}
      {detail.error && <ErrorPanel message={detail.error} onRetry={detail.reload} />}

      {data && (
        <>
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className={`relative overflow-hidden rounded-2xl border p-6 ${meta.border} ${meta.bg}`}
          >
            <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-white/[0.03] blur-2xl" />
            <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex items-start gap-4">
                <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-xl border ${meta.border} ${meta.bg} ${meta.tone}`}>
                  {data.decision === "permitted" ? (
                    <ShieldCheck size={22} />
                  ) : data.decision === "postponed" ? (
                    <Droplets size={22} />
                  ) : (
                    <ShieldAlert size={22} />
                  )}
                </span>
                <div>
                  <p className="text-[10px] uppercase tracking-[0.2em] text-mist/60">Decision</p>
                  <h2 className={`mt-1 font-display text-xl font-semibold leading-snug ${meta.tone} sm:text-2xl`}>
                    {decision?.label || meta.full}
                  </h2>
                  <p className="mt-2 max-w-2xl text-[12px] leading-relaxed text-mist">
                    {decision?.next_action}
                  </p>
                </div>
              </div>
              <DecisionBadge decision={data.decision} />
            </div>

            <div className="mt-5 grid gap-2 sm:grid-cols-3">
              {[
                ["Treated volume", `${formatNumber(data.final?.volume_l, 1)} L`],
                ["Soil moisture considered", `${formatNumber(decision?.soil_moisture_pct ?? moisture, 0)}%`],
                ["Criteria source", "Your configured thresholds"],
              ].map(([label, value]) => (
                <div key={label} className="rounded-lg border border-white/10 bg-abyss/30 px-3 py-2.5">
                  <p className="text-[9px] uppercase tracking-wider text-mist/50">{label}</p>
                  <p className="mt-0.5 text-[12px] text-ice">{value}</p>
                </div>
              ))}
            </div>
          </motion.div>

          <div className="grid gap-4 lg:grid-cols-[1.25fr_0.75fr]">
            <div className="space-y-4">
              <div className="card">
                <p className="eyebrow">Why this decision</p>
                <h2 className="mt-1 font-display text-base font-semibold">Reasons</h2>
                <ul className="mt-4 space-y-2.5">
                  {(decision?.reasons || ["No evaluation stored yet."]).map((reason, index) => (
                    <li key={index} className="flex items-start gap-2.5 rounded-lg bg-white/[0.025] px-3.5 py-2.5">
                      <span className="mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full border border-cyan/30 text-[8px] text-cyan">
                        {index + 1}
                      </span>
                      <p className="text-[12px] leading-relaxed text-mist">{reason}</p>
                    </li>
                  ))}
                </ul>
                <div className="mt-4 rounded-xl border border-amber-400/20 bg-amber-400/[0.05] p-3.5">
                  <p className="flex items-center gap-1.5 text-[11px] font-medium text-amber-300">
                    <Info size={12} /> Important limitation
                  </p>
                  <ul className="mt-2 space-y-1.5 text-[10px] leading-relaxed text-amber-100/70">
                    {(decision?.warnings || [
                      "pH, TDS and turbidity do not establish microbiological safety.",
                    ]).map((warning) => (
                      <li key={warning}>• {warning}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="card">
                  <p className="flex items-center gap-2 text-[11px] font-medium text-aqua">
                    <CheckCircle2 size={13} /> Parameters passed
                  </p>
                  <div className="mt-3 space-y-2">
                    {(decision?.passed || []).map((item) => (
                      <div key={item.key} className="flex items-center justify-between rounded-lg border border-aqua/20 bg-aqua/[0.04] px-3 py-2">
                        <span className="text-[11px] text-ice/80">{item.label}</span>
                        <span className="font-mono text-[11px] text-aqua">
                          {formatNumber(item.value, 2)} {item.unit}
                        </span>
                      </div>
                    ))}
                    {!(decision?.passed || []).length && (
                      <p className="text-[11px] text-mist">None.</p>
                    )}
                  </div>
                </div>

                <div className="card">
                  <p className="flex items-center gap-2 text-[11px] font-medium text-red-300">
                    <XCircle size={13} /> Parameters failed
                  </p>
                  <div className="mt-3 space-y-2">
                    {(decision?.failed || []).map((item) => (
                      <div key={item.key} className="flex items-center justify-between rounded-lg border border-red-400/20 bg-red-500/[0.04] px-3 py-2">
                        <span className="text-[11px] text-ice/80">{item.label}</span>
                        <span className="font-mono text-[11px] text-red-300">
                          {formatNumber(item.value, 2)} {item.unit}
                        </span>
                      </div>
                    ))}
                    {!(decision?.failed || []).length && (
                      <p className="text-[11px] text-mist">None.</p>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <div className="card">
                <p className="eyebrow">Soil moisture input</p>
                <div className="mt-3 flex items-end justify-between">
                  <p className="font-display text-3xl font-semibold text-ice">
                    {Math.round(moisture)}
                    <span className="text-base text-mist">%</span>
                  </p>
                  <span className={`chip ${moisture >= 65 ? "chip-cyan" : "chip-aqua"}`}>
                    {moisture >= 65 ? "Soil already moist" : "Irrigation likely useful"}
                  </span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  step="1"
                  value={moisture}
                  onChange={(event) => setMoisture(Number(event.target.value))}
                  className="mt-4 w-full"
                  aria-label="Soil moisture percentage"
                />
                <div className="mt-1 flex justify-between text-[9px] text-mist/50">
                  <span>Dry</span>
                  <span>Field capacity</span>
                </div>
                <button className="btn-primary mt-4 w-full" onClick={evaluate} disabled={evaluating}>
                  {evaluating ? <Loader2 size={14} className="animate-spin" /> : <RefreshCw size={14} />}
                  Re-evaluate decision
                </button>
                <p className="mt-2.5 text-[10px] leading-relaxed text-mist/55">
                  Re-evaluation re-applies the current criteria and stores the result on the session.
                </p>
              </div>

              <div className="card">
                <p className="eyebrow">Criteria used</p>
                <div className="mt-3 space-y-1.5 text-[11px]">
                  {decision?.criteria &&
                    [
                      ["pH band", `${decision.criteria.ph_min}–${decision.criteria.ph_max}`],
                      ["TDS preferred", `≤ ${decision.criteria.tds_preferred_max_ppm} ppm`],
                      ["TDS hard limit", `≤ ${decision.criteria.tds_hard_max_ppm} ppm`],
                      ["Turbidity preferred", `≤ ${decision.criteria.turbidity_preferred_max_ntu} NTU`],
                      ["Postpone above", `${decision.criteria.soil_moisture_postpone_pct}% moisture`],
                      ["Minimum reuse volume", `${decision.criteria.min_reuse_volume_l} L`],
                    ].map(([label, value]) => (
                      <div key={label} className="flex items-center justify-between border-b border-white/[0.05] pb-1.5 last:border-0">
                        <span className="text-mist">{label}</span>
                        <span className="font-mono text-ice/85">{value}</span>
                      </div>
                    ))}
                </div>
              </div>

              <div className="card">
                <p className="eyebrow">Next step</p>
                <p className="mt-2 text-[12px] leading-relaxed text-mist">
                  {data.decision === "permitted"
                    ? "Take this session to the irrigation simulator. Only the calculated requirement should be applied."
                    : data.decision === "postponed"
                      ? "Storage is recommended until soil moisture drops. You can still test the irrigation math."
                      : "Do not irrigate with this batch in the simulation. Review the treatment assumptions and re-run."}
                </p>
                <Link
                  to={`/app/irrigation/${data.id}`}
                  className={`mt-4 w-full ${data.decision === "permitted" ? "btn-primary" : "btn-secondary"} text-xs`}
                >
                  <Sprout size={13} /> Open irrigation simulator
                </Link>
                <Link to={`/app/treatment/${data.id}`} className="btn-ghost mt-2 w-full text-xs">
                  <Droplets size={13} /> Back to treatment
                </Link>
              </div>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-4">
            {[
              { key: "permitted", label: "Permitted", icon: CheckCircle2 },
              { key: "postponed", label: "Postponed", icon: Droplets },
              { key: "further_treatment", label: "Further treatment", icon: CircleSlash },
              { key: "diversion", label: "Diversion", icon: ShieldAlert },
            ].map((item) => (
              <div
                key={item.key}
                className={`rounded-xl border p-3.5 transition ${
                  data.decision === item.key
                    ? "border-cyan/35 bg-cyan/[0.05]"
                    : "border-white/[0.07] bg-white/[0.02] opacity-60"
                }`}
              >
                <item.icon size={15} className={data.decision === item.key ? "text-cyan" : "text-mist"} />
                <p className="mt-2 text-[11px] font-medium text-ice/85">{item.label}</p>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
