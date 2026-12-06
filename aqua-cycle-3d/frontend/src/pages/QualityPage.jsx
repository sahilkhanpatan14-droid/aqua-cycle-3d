import { motion } from "framer-motion";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Beaker,
  Check,
  Cpu,
  Droplets,
  Info,
  RotateCw,
  Save,
  ShieldAlert,
  SlidersHorizontal,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import ChartTooltip from "../components/ChartTooltip";
import EmptyState from "../components/EmptyState";
import ErrorPanel from "../components/ErrorPanel";
import Gauge from "../components/Gauge";
import PageLoader from "../components/Loader";
import PageHeader from "../components/PageHeader";
import SessionPicker from "../components/SessionPicker";
import { DataBadge, DecisionBadge } from "../components/StatusBadge";
import { useToast } from "../context/ToastContext";
import useAsync from "../hooks/useAsync";
import useSessions from "../hooks/useSessions";
import { api } from "../lib/api";
import { formatDate, formatDateTime, formatNumber } from "../lib/format";

const AXIS = { fontSize: 10, fill: "#7FA3B8" };

function tone(key, value, criteria) {
  if (!criteria || value == null) return "neutral";
  if (key === "ph") {
    if (value >= criteria.ph_min && value <= criteria.ph_max) return "good";
    if (value >= criteria.ph_min - 0.6 && value <= criteria.ph_max + 0.6) return "warn";
    return "bad";
  }
  if (key === "tds") {
    if (value <= criteria.tds_preferred_max_ppm) return "good";
    if (value <= criteria.tds_hard_max_ppm) return "warn";
    return "bad";
  }
  if (value <= criteria.turbidity_preferred_max_ntu) return "good";
  if (value <= criteria.turbidity_hard_max_ntu) return "warn";
  return "bad";
}

export default function QualityPage() {
  const { sessions, loading, error, selected, selectedId, select, reload } = useSessions("/app/quality");
  const { push } = useToast();
  const detail = useAsync(
    () => (selectedId ? api.simulations.get(selectedId) : Promise.resolve(null)),
    [selectedId]
  );
  const config = useAsync(() => api.config.get(), []);

  const [criteriaForm, setCriteriaForm] = useState(null);
  const [savingCriteria, setSavingCriteria] = useState(false);

  useEffect(() => {
    if (config.data?.criteria) setCriteriaForm(config.data.criteria);
  }, [config.data]);

  if (loading) return <PageLoader label="Loading quality sessions…" />;
  if (error) return <ErrorPanel message={error} onRetry={reload} />;

  if (!sessions.length) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Water quality"
          title="Measure, model, compare."
          description="Quality analysis compares your measured sample values with the simulated post-treatment output of each session."
        />
        <EmptyState
          icon={Activity}
          title="No treatment sessions yet"
          description="Register a sample and run the 3D treatment plant to generate quality data."
          action={
            <Link to="/app/treatment" className="btn-primary btn-sm">
              Start a simulation <ArrowRight size={13} />
            </Link>
          }
        />
      </div>
    );
  }

  const data = detail.data;
  const criteria = data?.decision_detail?.criteria || config.data?.criteria;

  const saveCriteria = async () => {
    if (!criteriaForm) return;
    setSavingCriteria(true);
    try {
      await api.config.updateCriteria({
        ph_min: Number(criteriaForm.ph_min),
        ph_max: Number(criteriaForm.ph_max),
        tds_preferred_max_ppm: Number(criteriaForm.tds_preferred_max_ppm),
        tds_hard_max_ppm: Number(criteriaForm.tds_hard_max_ppm),
        turbidity_preferred_max_ntu: Number(criteriaForm.turbidity_preferred_max_ntu),
        turbidity_hard_max_ntu: Number(criteriaForm.turbidity_hard_max_ntu),
        soil_moisture_postpone_pct: Number(criteriaForm.soil_moisture_postpone_pct),
        target_soil_moisture_pct: Number(criteriaForm.target_soil_moisture_pct),
        min_reuse_volume_l: Number(criteriaForm.min_reuse_volume_l),
      });
      push("Suitability criteria updated. Re-evaluate a decision to apply them.", "success");
      config.reload();
      detail.reload();
      reload();
    } catch (caught) {
      push(caught.message, "error");
    } finally {
      setSavingCriteria(false);
    }
  };

  const resetCriteria = async () => {
    try {
      await api.config.resetCriteria();
      push("Criteria reset to the project defaults.", "success");
      config.reload();
      detail.reload();
    } catch (caught) {
      push(caught.message, "error");
    }
  };

  const chartData = (data?.stages || []).map((stage) => ({
    label: String(stage.order).padStart(2, "0"),
    name: stage.name,
    turbidity: stage.turbidity_ntu,
    tds: stage.tds_ppm,
    ph: stage.ph,
  }));

  const historical = sessions.slice(0, 10);

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Step 3 · Analysis"
        title="Water quality analysis."
        description="Initial values are what you measured. Final values are what the model calculated. Both datasets are stored separately and neither overwrites the other."
      />

      <SessionPicker sessions={sessions} value={selectedId} onChange={select} />

      {!data && detail.loading && <PageLoader label="Loading session quality…" />}
      {detail.error && <ErrorPanel message={detail.error} onRetry={detail.reload} />}

      {data && (
        <>
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="card">
              <div className="flex items-center justify-between">
                <div>
                  <p className="eyebrow">Before treatment</p>
                  <h2 className="mt-1 font-display text-lg font-semibold">Measured initial sample</h2>
                </div>
                <DataBadge />
              </div>
              <div className="mt-4 grid grid-cols-3 gap-2">
                <Gauge value={data.initial.ph} min={0} max={14} label="pH" digits={2} tone={tone("ph", data.initial.ph, criteria)} hint="measured" />
                <Gauge value={data.initial.tds_ppm} min={0} max={1200} label="TDS" unit="ppm" digits={0} tone={tone("tds", data.initial.tds_ppm, criteria)} hint="measured" />
                <Gauge value={data.initial.turbidity_ntu} min={0} max={400} label="Turbidity" unit="NTU" digits={1} tone={tone("turbidity", data.initial.turbidity_ntu, criteria)} hint="measured" />
              </div>
              <p className="mt-4 border-t border-white/[0.07] pt-3 text-[10px] text-mist/60">
                {data.sample_code} · {data.source} · {formatNumber(data.initial.volume_l, 1)} L collected
                {data.is_demo ? " · demo data" : ""}
              </p>
            </div>

            <div className="card">
              <div className="flex items-center justify-between">
                <div>
                  <p className="eyebrow">After treatment</p>
                  <h2 className="mt-1 font-display text-lg font-semibold">Simulated final output</h2>
                </div>
                <DataBadge simulated />
              </div>
              <div className="mt-4 grid grid-cols-3 gap-2">
                <Gauge value={data.final.ph} min={0} max={14} label="pH" digits={2} tone={tone("ph", data.final.ph, criteria)} hint="modelled" />
                <Gauge value={data.final.tds_ppm} min={0} max={1200} label="TDS" unit="ppm" digits={0} tone={tone("tds", data.final.tds_ppm, criteria)} hint="modelled" />
                <Gauge value={data.final.turbidity_ntu} min={0} max={400} label="Turbidity" unit="NTU" digits={1} tone={tone("turbidity", data.final.turbidity_ntu, criteria)} hint="modelled" />
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-white/[0.07] pt-3">
                <p className="text-[10px] text-mist/60">
                  Model v{data.assumptions_version} · {formatDateTime(data.started_at)}
                </p>
                <DecisionBadge decision={data.decision} short />
              </div>
            </div>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="grid gap-4 lg:grid-cols-2"
          >
            <div className="card">
              <div className="flex items-center justify-between">
                <div>
                  <p className="eyebrow">Parameter journey</p>
                  <h2 className="mt-1 font-display text-base font-semibold">Turbidity by stage</h2>
                </div>
                <span className="chip-cyan">NTU</span>
              </div>
              <div className="mt-4 h-[220px]">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData} margin={{ top: 5, right: 8, left: -22, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                    <XAxis dataKey="label" tick={AXIS} axisLine={false} tickLine={false} />
                    <YAxis tick={AXIS} axisLine={false} tickLine={false} width={44} />
                    <Tooltip content={<ChartTooltip unit="NTU" />} />
                    <Line
                      type="monotone"
                      dataKey="turbidity"
                      name="Turbidity"
                      stroke="#00D9FF"
                      strokeWidth={2.2}
                      dot={{ r: 2.5, fill: "#00D9FF" }}
                      activeDot={{ r: 5 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="card">
              <div className="flex items-center justify-between">
                <div>
                  <p className="eyebrow">Parameter journey</p>
                  <h2 className="mt-1 font-display text-base font-semibold">TDS by stage</h2>
                </div>
                <span className="chip-aqua">ppm</span>
              </div>
              <div className="mt-4 h-[220px]">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData} margin={{ top: 5, right: 8, left: -12, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                    <XAxis dataKey="label" tick={AXIS} axisLine={false} tickLine={false} />
                    <YAxis tick={AXIS} axisLine={false} tickLine={false} width={48} />
                    <Tooltip content={<ChartTooltip unit="ppm" />} />
                    <Line
                      type="monotone"
                      dataKey="tds"
                      name="TDS"
                      stroke="#00FFC6"
                      strokeWidth={2.2}
                      dot={{ r: 2.5, fill: "#00FFC6" }}
                      activeDot={{ r: 5 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </motion.div>

          <div className="grid gap-4 lg:grid-cols-[1.15fr_0.85fr]">
            <div className="card">
              <p className="eyebrow">Criteria check</p>
              <h2 className="mt-1 font-display text-base font-semibold">Suitability parameters</h2>
              <div className="mt-4 space-y-2.5">
                {(data.decision_detail?.passed || []).map((item) => (
                  <div key={item.key} className="flex items-center justify-between gap-3 rounded-lg border border-aqua/20 bg-aqua/[0.04] px-3.5 py-2.5">
                    <div className="flex items-center gap-2">
                      <span className="grid h-5 w-5 place-items-center rounded-full bg-aqua/15 text-aqua">
                        <Check size={11} />
                      </span>
                      <span className="text-[12px] text-ice/85">{item.label}</span>
                    </div>
                    <div className="text-right">
                      <p className="font-mono text-[11px] text-aqua">{formatNumber(item.value, 2)} {item.unit}</p>
                      <p className="text-[9px] text-mist/50">criterion {item.criterion}</p>
                    </div>
                  </div>
                ))}
                {(data.decision_detail?.failed || []).map((item) => (
                  <div key={item.key} className="flex items-center justify-between gap-3 rounded-lg border border-red-400/25 bg-red-500/[0.05] px-3.5 py-2.5">
                    <div className="flex items-center gap-2">
                      <span className="grid h-5 w-5 place-items-center rounded-full bg-red-400/15 text-red-300">
                        <AlertTriangle size={11} />
                      </span>
                      <span className="text-[12px] text-ice/85">{item.label}</span>
                    </div>
                    <div className="text-right">
                      <p className="font-mono text-[11px] text-red-300">{formatNumber(item.value, 2)} {item.unit}</p>
                      <p className="text-[9px] text-mist/50">criterion {item.criterion}</p>
                    </div>
                  </div>
                ))}
                {!(data.decision_detail?.passed || []).length && !(data.decision_detail?.failed || []).length && (
                  <p className="text-xs text-mist">No decision has been evaluated for this session yet.</p>
                )}
              </div>

              <div className="mt-4 rounded-xl border border-amber-400/20 bg-amber-400/[0.05] p-3.5">
                <p className="flex items-center gap-1.5 text-[11px] font-medium text-amber-300">
                  <ShieldAlert size={12} /> What this analysis cannot tell you
                </p>
                <ul className="mt-2 space-y-1.5 text-[10px] leading-relaxed text-amber-100/70">
                  <li>• pH, TDS and turbidity are screening parameters, not microbial indicators.</li>
                  <li>• UV log-reduction is computed from an assumed dose, not measured inactivation.</li>
                  <li>• No pathogens, heavy metals, surfactants or micropollutants are tested.</li>
                  <li>• Simulated results must not be used as evidence of safe reuse.</li>
                </ul>
              </div>
            </div>

            <div className="card">
              <div className="flex items-center gap-2">
                <SlidersHorizontal size={15} className="text-cyan" />
                <div>
                  <p className="eyebrow">Configuration</p>
                  <h2 className="font-display text-base font-semibold">Suitability criteria</h2>
                </div>
              </div>
              {criteriaForm ? (
                <div className="mt-4 space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    {[
                      ["ph_min", "pH minimum", 0, 14, 0.1],
                      ["ph_max", "pH maximum", 0, 14, 0.1],
                      ["tds_preferred_max_ppm", "TDS preferred max", 50, 5000, 10],
                      ["tds_hard_max_ppm", "TDS hard max", 50, 5000, 10],
                      ["turbidity_preferred_max_ntu", "Turbidity preferred max", 1, 1000, 1],
                      ["turbidity_hard_max_ntu", "Turbidity hard max", 1, 4000, 1],
                      ["soil_moisture_postpone_pct", "Postpone above (%)", 0, 100, 1],
                      ["target_soil_moisture_pct", "Irrigation target (%)", 0, 100, 1],
                    ].map(([key, label, min, max, step]) => (
                      <div key={key}>
                        <label className="mb-1 block text-[10px] text-mist/70">{label}</label>
                        <input
                          type="number"
                          min={min}
                          max={max}
                          step={step}
                          className="field px-2.5 py-2 text-xs"
                          value={criteriaForm[key]}
                          onChange={(event) =>
                            setCriteriaForm({ ...criteriaForm, [key]: event.target.value })
                          }
                        />
                      </div>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <button className="btn-primary btn-sm flex-1" onClick={saveCriteria} disabled={savingCriteria}>
                      <Save size={12} /> Save criteria
                    </button>
                    <button className="btn-ghost btn-sm" onClick={resetCriteria}>
                      <RotateCw size={12} /> Reset
                    </button>
                  </div>
                  <p className="text-[10px] leading-relaxed text-mist/55">
                    Stored against your account. Existing decisions keep their original evaluation
                    until you re-run the decision engine.
                  </p>
                </div>
              ) : (
                <div className="mt-4 h-32 animate-pulse rounded-lg bg-white/[0.04]" />
              )}
            </div>
          </div>

          <div className="card">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="eyebrow">Historical readings</p>
                <h2 className="mt-1 font-display text-base font-semibold">Measured vs simulated across sessions</h2>
              </div>
              <Link to="/app/history" className="text-[11px] text-cyan hover:underline">Full history</Link>
            </div>
            <div className="table-wrap mt-4">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Session</th>
                    <th>Sample</th>
                    <th>Initial pH</th>
                    <th>Final pH</th>
                    <th>Turbidity</th>
                    <th>TDS</th>
                    <th>Decision</th>
                  </tr>
                </thead>
                <tbody>
                  {historical.map((session) => (
                    <tr key={session.id} className={session.id === data.id ? "bg-cyan/[0.04]" : ""}>
                      <td>
                        <button onClick={() => select(session.id)} className="font-mono text-xs text-cyan hover:underline">
                          {session.session_code}
                        </button>
                        <p className="text-[10px] text-mist/50">{formatDate(session.started_at)}</p>
                      </td>
                      <td className="text-xs">{session.sample_code}</td>
                      <td className="font-mono text-xs">{formatNumber(session.initial?.ph, 2)}</td>
                      <td className="font-mono text-xs text-aqua">{formatNumber(session.final?.ph, 2)}</td>
                      <td className="font-mono text-xs">
                        {formatNumber(session.initial?.turbidity_ntu, 1)} → {formatNumber(session.final?.turbidity_ntu, 1)}
                      </td>
                      <td className="font-mono text-xs">
                        {formatNumber(session.initial?.tds_ppm)} → {formatNumber(session.final?.tds_ppm)}
                      </td>
                      <td><DecisionBadge decision={session.decision} short /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="rounded-xl border border-cyan/15 bg-cyan/[0.04] p-4 text-[11px] leading-relaxed text-mist">
            <p className="mb-1 flex items-center gap-1.5 font-medium text-cyan">
              <Info size={12} /> Limits of the simulated analysis
            </p>
            <p>
              Treatment efficiencies, pH buffering and UV log-reduction are configurable model
              assumptions. They are deterministic and reproducible but were not experimentally
              validated in this project. A real reuse system requires laboratory testing for
              microbiological and chemical safety, regulatory approval and site-specific risk
              assessment.
            </p>
          </div>
        </>
      )}
    </div>
  );
}
