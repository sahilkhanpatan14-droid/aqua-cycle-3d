import { motion } from "framer-motion";
import {
  ArrowRight,
  ArrowDownToLine,
  Beaker,
  ChartSpline,
  Cpu,
  Droplets,
  FlaskConical,
  Recycle,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Sprout,
  Waves,
} from "lucide-react";
import { useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Link, useNavigate } from "react-router-dom";
import ChartTooltip from "../components/ChartTooltip";
import EmptyState from "../components/EmptyState";
import ErrorPanel from "../components/ErrorPanel";
import MiniGaugeStack from "../components/MiniGaugeStack";
import PageLoader from "../components/Loader";
import PageHeader from "../components/PageHeader";
import StatCard from "../components/StatCard";
import { DecisionBadge } from "../components/StatusBadge";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import useAsync from "../hooks/useAsync";
import { api } from "../lib/api";
import { formatDate, formatDateTime, formatLitres, formatNumber } from "../lib/format";
import LazyScene from "../three/LazyScene";
import WaterOrb from "../three/WaterOrb";

const CHART_STYLE = { fontSize: 10, fill: "#7FA3B8" };

export default function DashboardPage() {
  const { user } = useAuth();
  const { push } = useToast();
  const navigate = useNavigate();
  const summary = useAsync(() => api.analytics.summary(), []);
  const trends = useAsync(() => api.analytics.trends(30), []);
  const sessions = useAsync(() => api.simulations.list({ limit: 6 }), []);
  const [demoBusy, setDemoBusy] = useState(false);

  const totals = summary.data?.totals;
  const latest = summary.data?.latest_session;
  const isLoading = summary.loading || trends.loading || sessions.loading;

  const refresh = () => {
    summary.reload();
    trends.reload();
    sessions.reload();
  };

  const runDemo = async () => {
    setDemoBusy(true);
    try {
      const sample = await api.samples.demo();
      const session = await api.simulations.start(sample.id);
      push("Demo sample generated and simulated. Values are clearly labelled as demo data.", "success");
      navigate(`/app/treatment/${session.id}?autoplay=1`);
    } catch (caught) {
      push(caught.message, "error");
    } finally {
      setDemoBusy(false);
    }
  };

  if (isLoading) return <PageLoader label="Loading your water intelligence…" />;
  if (summary.error) return <ErrorPanel message={summary.error} onRetry={refresh} />;

  const chartData = (trends.data || []).map((day) => ({
    ...day,
    label: formatDate(day.date, { year: undefined }),
  }));

  const empty = (totals?.samples_collected || 0) === 0;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Command centre"
        title={`Welcome back, ${user?.full_name?.split(" ")[0] || "engineer"}.`}
        description={
          empty
            ? "Register your first measured greywater sample to unlock the 3D treatment plant and irrigation decision engine."
            : "A live read of your simulated greywater system: collection, treatment, reuse and environmental benefit."
        }
        actions={
          <>
            <button onClick={refresh} className="btn-ghost btn-sm" aria-label="Refresh dashboard">
              <RefreshCw size={13} /> Refresh
            </button>
            <Link to="/app/samples" className="btn-primary btn-sm">
              <FlaskConical size={14} /> New sample
            </Link>
          </>
        }
      />

      <div className="flex items-start gap-3 rounded-xl border border-cyan/20 bg-cyan/[0.05] px-4 py-3">
        <Cpu size={15} className="mt-0.5 shrink-0 text-cyan" />
        <p className="text-[11px] leading-relaxed text-mist">
          <strong className="font-medium text-ice">Simulation environment.</strong> All treated-water
          values below are model outputs from your measured samples. No sensors are connected and no
          physical treatment takes place.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard
          icon={Droplets}
          label="Greywater collected"
          value={formatLitres(totals?.water_collected_l, 0)}
          hint={`${formatNumber(totals?.samples_collected)} registered sample${totals?.samples_collected === 1 ? "" : "s"}`}
          accent="cyan"
          delay={0}
        />
        <StatCard
          icon={Waves}
          label="Water processed (model)"
          value={formatLitres(totals?.water_processed_l, 0)}
          hint="Distinct sample volume sent through the plant"
          accent="teal"
          delay={0.04}
        />
        <StatCard
          icon={Recycle}
          label="Approved for reuse"
          value={formatLitres(totals?.approved_reuse_l, 0)}
          hint={`${totals?.reuse_rate_pct ?? 0}% of processed volume`}
          accent="aqua"
          delay={0.08}
          badge={<span className="chip-aqua">Screened</span>}
        />
        <StatCard
          icon={ArrowDownToLine}
          label="Water diverted"
          value={formatLitres(totals?.diverted_l, 0)}
          hint="Failed hard criteria in the simulation"
          accent="red"
          delay={0.12}
        />
        <StatCard
          icon={Sprout}
          label="Estimated freshwater saved"
          value={formatLitres(totals?.freshwater_saved_l ?? 0, 0)}
          hint={`${formatNumber(totals?.irrigation_events)} irrigation event(s) applied`}
          accent="violet"
          delay={0.16}
        />
        <StatCard
          icon={Beaker}
          label="Treatment sessions"
          value={formatNumber(totals?.sessions_run)}
          hint={latest ? `Latest ${latest.session_code}` : "No sessions yet"}
          accent="amber"
          delay={0.2}
        />
      </div>

      {empty ? (
        <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
          <EmptyState
            icon={FlaskConical}
            title="Start with a real measured sample"
            description="Aqua Cycle 3D never invents default readings. Enter the pH, TDS and turbidity you measured, and the treatment engine will use exactly those values as its baseline."
            action={
              <div className="flex flex-wrap justify-center gap-2">
                <Link to="/app/samples" className="btn-primary btn-sm">
                  Register a sample <ArrowRight size={13} />
                </Link>
                <button onClick={runDemo} className="btn-secondary btn-sm" disabled={demoBusy}>
                  <Sparkles size={13} /> {demoBusy ? "Generating…" : "Use demo sample"}
                </button>
              </div>
            }
          />
          <div className="card">
            <p className="eyebrow">How it works</p>
            <ol className="mt-4 space-y-3">
              {[
                "Collect 20–100 L of greywater and measure pH, TDS and turbidity.",
                "Register the sample; it gets a unique ID and an audit trail.",
                "Run the 3D plant, then review quality, decision and irrigation.",
              ].map((step, index) => (
                <li key={step} className="flex gap-3">
                  <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full border border-cyan/30 font-mono text-[10px] text-cyan">
                    {index + 1}
                  </span>
                  <p className="text-[12px] leading-relaxed text-mist">{step}</p>
                </li>
              ))}
            </ol>
            <p className="mt-4 rounded-lg border border-amber-400/20 bg-amber-400/[0.05] p-3 text-[10px] leading-relaxed text-amber-200/80">
              Demo mode creates a record flagged <span className="font-mono">is_demo = true</span>. It is
              for evaluation only.
            </p>
          </div>
        </div>
      ) : (
        <>
          <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              className="card"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="eyebrow">30-day water flow</p>
                  <h2 className="mt-1 font-display text-lg font-semibold">Collected vs reused</h2>
                </div>
                <Link to="/app/analytics" className="btn-ghost btn-sm">
                  Analytics <ArrowRight size={12} />
                </Link>
              </div>
              <div className="mt-5 h-[248px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData} margin={{ top: 4, right: 6, left: -18, bottom: 0 }}>
                    <defs>
                      <linearGradient id="collectedFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#00D9FF" stopOpacity={0.36} />
                        <stop offset="100%" stopColor="#00D9FF" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="reusedFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#00FFC6" stopOpacity={0.3} />
                        <stop offset="100%" stopColor="#00FFC6" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                    <XAxis dataKey="label" tick={CHART_STYLE} axisLine={false} tickLine={false} minTickGap={28} />
                    <YAxis tick={CHART_STYLE} axisLine={false} tickLine={false} width={44} />
                    <Tooltip content={<ChartTooltip />} />
                    <Area
                      type="monotone"
                      dataKey="collected_l"
                      name="Collected"
                      stroke="#00D9FF"
                      strokeWidth={1.8}
                      fill="url(#collectedFill)"
                    />
                    <Area
                      type="monotone"
                      dataKey="reused_l"
                      name="Reused"
                      stroke="#00FFC6"
                      strokeWidth={1.8}
                      fill="url(#reusedFill)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-2 flex items-center gap-4 text-[10px] text-mist">
                <span className="flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-cyan" /> Collected</span>
                <span className="flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-aqua" /> Reused (applied)</span>
              </div>
            </motion.div>

            <div className="card relative overflow-hidden">
              <div className="flex items-start justify-between">
                <div>
                  <p className="eyebrow">Water quality</p>
                  <h2 className="mt-1 font-display text-lg font-semibold">
                    {latest ? latest.sample_code : "Latest session"}
                  </h2>
                </div>
                {latest && <DecisionBadge decision={latest.decision} short />}
              </div>
              {latest ? (
                <>
                  <div className="mt-5">
                    <MiniGaugeStack initial={latest.initial} final={latest.final} />
                  </div>
                  <div className="mt-5 flex items-center justify-between border-t border-white/[0.07] pt-4">
                    <div className="text-[10px] text-mist/60">
                      <p>{latest.source} · {formatDate(latest.started_at)}</p>
                      <p className="mt-0.5">Final volume {formatLitres(latest.final?.volume_l, 1)}</p>
                    </div>
                    <Link to={`/app/quality/${latest.id}`} className="btn-secondary btn-sm">
                      Inspect
                    </Link>
                  </div>
                </>
              ) : (
                <p className="mt-6 text-sm text-mist">No treated session yet.</p>
              )}
            </div>
          </div>

          <div className="grid min-w-0 gap-4 lg:grid-cols-[1.6fr_1fr]">
            <div className="card min-w-0">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <p className="eyebrow">Recent sessions</p>
                  <h2 className="mt-1 font-display text-lg font-semibold">Treatment history</h2>
                </div>
                <Link to="/app/history" className="text-[11px] text-cyan hover:underline">
                  View all
                </Link>
              </div>
              <div className="table-wrap">
                <table className="data-table min-w-[540px]">
                  <thead>
                    <tr>
                      <th>Session</th>
                      <th>Source</th>
                      <th>Turbidity</th>
                      <th>Decision</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {(sessions.data || []).map((session) => (
                      <tr key={session.id}>
                        <td>
                          <p className="font-mono text-xs text-ice">{session.session_code}</p>
                          <p className="text-[10px] text-mist/60">{formatDateTime(session.started_at)}</p>
                        </td>
                        <td className="text-xs">{session.source}</td>
                        <td className="font-mono text-xs">
                          {formatNumber(session.initial?.turbidity_ntu, 1)} →{" "}
                          <span className="text-aqua">{formatNumber(session.final?.turbidity_ntu, 1)}</span>
                          <span className="ml-1 text-[10px] text-mist/50">NTU</span>
                        </td>
                        <td><DecisionBadge decision={session.decision} short /></td>
                        <td className="text-right">
                          <Link
                            to={`/app/treatment/${session.id}`}
                            className="text-[11px] text-cyan hover:underline"
                          >
                            Open
                          </Link>
                        </td>
                      </tr>
                    ))}
                    {!(sessions.data || []).length && (
                      <tr>
                        <td colSpan={5} className="py-8 text-center text-xs text-mist">
                          No sessions yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="space-y-4">
              <div className="card overflow-hidden pb-2">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="eyebrow">3D water model</p>
                    <h2 className="mt-1 font-display text-base font-semibold">Latest treated output</h2>
                  </div>
                  <span className="chip-muted">WebGL</span>
                </div>
                <LazyScene minHeight={190} compact label="Priming the water model…">
                  <WaterOrb height={190} />
                </LazyScene>
                <p className="pb-3 text-[10px] leading-relaxed text-mist/55">
                  Visual only: an abstract representation of the latest simulated water, not a
                  sample photograph.
                </p>
              </div>

              <div className="card">
                <p className="eyebrow">Quick actions</p>
                <div className="mt-4 grid grid-cols-2 gap-2">
                  {[
                    { to: "/app/samples", label: "Add sample", icon: FlaskConical },
                    { to: "/app/treatment", label: "3D plant", icon: Waves },
                    { to: "/app/decision", label: "Decision", icon: ShieldCheck },
                    { to: "/app/analytics", label: "Reports", icon: ChartSpline },
                  ].map((action) => (
                    <Link
                      key={action.to}
                      to={action.to}
                      className="group flex flex-col gap-2 rounded-xl border border-white/[0.08] bg-white/[0.02] p-3 transition hover:border-cyan/30 hover:bg-cyan/[0.05]"
                    >
                      <action.icon size={16} className="text-cyan/80" />
                      <span className="text-[11px] font-medium text-ice/85">{action.label}</span>
                    </Link>
                  ))}
                </div>
              </div>

              <div className="card">
                <p className="eyebrow">Model performance</p>
                <div className="mt-4 space-y-3">
                  <div>
                    <div className="flex justify-between text-[11px]">
                      <span className="text-mist">Avg. turbidity removal</span>
                      <span className="font-mono text-aqua">
                        {formatNumber(totals?.average_turbidity_removal_pct, 1)}%
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-cyan to-aqua"
                        style={{ width: `${Math.min(100, totals?.average_turbidity_removal_pct || 0)}%` }}
                      />
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-[11px]">
                      <span className="text-mist">Avg. TDS removal</span>
                      <span className="font-mono text-cyan">
                        {formatNumber(totals?.average_tds_removal_pct, 1)}%
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-cyan/60 to-turquoise"
                        style={{ width: `${Math.min(100, totals?.average_tds_removal_pct || 0)}%` }}
                      />
                    </div>
                  </div>
                </div>
                <p className="mt-4 text-[10px] leading-relaxed text-mist/55">
                  Values are model outputs from configurable stage assumptions, not measured
                  treatment efficiency.
                </p>
              </div>

              <button onClick={runDemo} className="btn-ghost w-full text-xs" disabled={demoBusy}>
                <Sparkles size={13} /> {demoBusy ? "Generating…" : "Generate demo sample & simulate"}
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
