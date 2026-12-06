import { motion } from "framer-motion";
import {
  ArrowDownToLine,
  BarChart3,
  ChartSpline,
  Download,
  Droplets,
  FileText,
  Loader2,
  Recycle,
  Sprout,
  Waves,
} from "lucide-react";
import { useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Link } from "react-router-dom";
import ChartTooltip from "../components/ChartTooltip";
import EmptyState from "../components/EmptyState";
import ErrorPanel from "../components/ErrorPanel";
import PageLoader from "../components/Loader";
import PageHeader from "../components/PageHeader";
import StatCard from "../components/StatCard";
import { DecisionBadge } from "../components/StatusBadge";
import { useToast } from "../context/ToastContext";
import useAsync from "../hooks/useAsync";
import { api, downloadBlob } from "../lib/api";
import { formatDate, formatDateTime, formatLitres, formatNumber } from "../lib/format";

const AXIS = { fontSize: 10, fill: "#7FA3B8" };
const COLORS = ["#00D9FF", "#00FFC6", "#13B8A6", "#7C9EFF"];

export default function AnalyticsPage() {
  const { push } = useToast();
  const summary = useAsync(() => api.analytics.summary(), []);
  const trends = useAsync(() => api.analytics.trends(30), []);
  const monthly = useAsync(() => api.analytics.monthly(6), []);
  const sessions = useAsync(() => api.simulations.list({ limit: 30 }), []);
  const records = useAsync(() => api.irrigation.records(), []);
  const [busyId, setBusyId] = useState(null);

  if (summary.loading || trends.loading || monthly.loading) {
    return <PageLoader label="Aggregating environmental analytics…" />;
  }
  if (summary.error) {
    return <ErrorPanel message={summary.error} onRetry={() => { summary.reload(); trends.reload(); monthly.reload(); }} />;
  }

  const totals = summary.data?.totals || {};
  const trendData = (trends.data || []).map((day) => ({
    ...day,
    label: formatDate(day.date, { year: undefined }),
  }));
  const monthlyData = (monthly.data || []).map((month) => ({
    ...month,
    short: month.month.slice(5),
  }));
  const sourceData = (summary.data?.by_source || []).filter((item) => item.volume_l > 0);
  const performance = (sessions.data || [])
    .slice(0, 8)
    .reverse()
    .map((session) => ({
      label: session.session_code.replace("TS-", ""),
      removal: session.turbidity_removal_pct,
    }));

  const downloadReport = async (session) => {
    setBusyId(session.id);
    try {
      const { blob, filename } = await api.simulations.report(session.id);
      downloadBlob(blob, filename);
      push(`Report downloaded for ${session.session_code}.`, "success");
    } catch (caught) {
      push(caught.message, "error");
    } finally {
      setBusyId(null);
    }
  };

  if (!totals.samples_collected) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Environmental impact"
          title="Analytics and reporting."
          description="Collected, processed, reused and diverted water with daily and monthly trends."
        />
        <EmptyState
          icon={BarChart3}
          title="Analytics will appear here"
          description="Register a sample and run a simulation; the analytics layer aggregates your sessions automatically."
          action={<Link to="/app/samples" className="btn-primary btn-sm">Register a sample</Link>}
        />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Environmental impact"
        title="Analytics and reporting."
        description="Aggregated from your registered samples, simulated sessions and recorded irrigation events. Every number is traceable to a record."
        actions={
          sessions.data?.[0] && (
            <button className="btn-primary btn-sm" onClick={() => downloadReport(sessions.data[0])} disabled={busyId === sessions.data[0].id}>
              {busyId === sessions.data[0].id ? <Loader2 size={13} className="animate-spin" /> : <Download size={13} />}
              Latest PDF
            </button>
          )
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={Droplets} label="Collected" value={formatLitres(totals.water_collected_l, 0)} hint={`${formatNumber(totals.samples_collected)} samples`} delay={0} />
        <StatCard icon={Waves} label="Processed (model)" value={formatLitres(totals.water_processed_l, 0)} hint={`${formatNumber(totals.sessions_run)} sessions`} accent="teal" delay={0.04} />
        <StatCard icon={Recycle} label="Approved reuse" value={formatLitres(totals.approved_reuse_l, 0)} hint={`${formatNumber(totals.reuse_rate_pct, 1)}% of processed`} accent="aqua" delay={0.08} />
        <StatCard icon={Sprout} label="Freshwater saved" value={formatLitres(totals.freshwater_saved_l, 0)} hint={`${formatNumber(totals.irrigation_events)} irrigation events`} accent="violet" delay={0.12} />
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="card">
          <p className="eyebrow">Daily trend · 30 days</p>
          <h2 className="mt-1 font-display text-base font-semibold">Collected, processed and reused</h2>
          <div className="mt-4 h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trendData} margin={{ top: 5, right: 8, left: -16, bottom: 0 }}>
                <defs>
                  <linearGradient id="anCollected" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#00D9FF" stopOpacity={0.32} />
                    <stop offset="100%" stopColor="#00D9FF" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="anReused" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#00FFC6" stopOpacity={0.28} />
                    <stop offset="100%" stopColor="#00FFC6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="label" tick={AXIS} axisLine={false} tickLine={false} minTickGap={26} />
                <YAxis tick={AXIS} axisLine={false} tickLine={false} width={44} />
                <Tooltip content={<ChartTooltip />} />
                <Legend wrapperStyle={{ fontSize: 10, color: "#9DB9C9" }} />
                <Area type="monotone" dataKey="collected_l" name="Collected" stroke="#00D9FF" fill="url(#anCollected)" strokeWidth={1.8} />
                <Area type="monotone" dataKey="processed_l" name="Processed" stroke="#7C9EFF" fill="none" strokeWidth={1.4} strokeDasharray="4 3" />
                <Area type="monotone" dataKey="reused_l" name="Reused" stroke="#00FFC6" fill="url(#anReused)" strokeWidth={1.8} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </motion.div>

        <div className="card">
          <p className="eyebrow">Water fate</p>
          <h2 className="mt-1 font-display text-base font-semibold">Approved vs diverted</h2>
          <div className="mt-3 h-[220px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={[
                    { name: "Approved reuse", value: totals.approved_reuse_l || 0 },
                    { name: "Diverted", value: totals.diverted_l || 0 },
                    { name: "Awaiting", value: totals.awaiting_treatment_l || 0 },
                  ]}
                  innerRadius={52}
                  outerRadius={78}
                  paddingAngle={3}
                  dataKey="value"
                  stroke="none"
                >
                  {COLORS.map((color) => (
                    <Cell key={color} fill={color} />
                  ))}
                </Pie>
                <Tooltip content={<ChartTooltip />} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="space-y-1.5 text-[11px]">
            {[
              ["Approved reuse", totals.approved_reuse_l, COLORS[0]],
              ["Diverted", totals.diverted_l, COLORS[1]],
              ["Further treatment / postponed", totals.awaiting_treatment_l, COLORS[2]],
            ].map(([label, value, color]) => (
              <div key={label} className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-mist">
                  <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: color }} />
                  {label}
                </span>
                <span className="font-mono text-ice/85">{formatLitres(value, 1)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="card">
          <p className="eyebrow">Monthly totals</p>
          <h2 className="mt-1 font-display text-base font-semibold">Collected vs reused</h2>
          <div className="mt-4 h-[240px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyData} margin={{ top: 5, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="label" tick={{ ...AXIS, fontSize: 9 }} axisLine={false} tickLine={false} />
                <YAxis tick={AXIS} axisLine={false} tickLine={false} width={44} />
                <Tooltip content={<ChartTooltip />} />
                <Bar dataKey="collected_l" name="Collected" fill="#0E5C78" radius={[4, 4, 0, 0]} />
                <Bar dataKey="reused_l" name="Reused" fill="#00FFC6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <p className="eyebrow">Treatment performance</p>
          <h2 className="mt-1 font-display text-base font-semibold">Turbidity removal by session</h2>
          <div className="mt-4 h-[240px]">
            {performance.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={performance} margin={{ top: 5, right: 8, left: -22, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                  <XAxis dataKey="label" tick={AXIS} axisLine={false} tickLine={false} />
                  <YAxis tick={AXIS} axisLine={false} tickLine={false} width={38} unit="%" />
                  <Tooltip content={<ChartTooltip unit="%" />} />
                  <Bar dataKey="removal" name="Turbidity removed" fill="#00D9FF" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <p className="pt-16 text-center text-xs text-mist">No sessions yet.</p>
            )}
          </div>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_1.4fr]">
        <div className="card">
          <p className="eyebrow">Sample sources</p>
          <h2 className="mt-1 font-display text-base font-semibold">Volume by collection point</h2>
          {sourceData.length ? (
            <>
              <div className="mt-3 h-[200px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={sourceData} dataKey="volume_l" nameKey="source" innerRadius={44} outerRadius={72} paddingAngle={3} stroke="none">
                      {sourceData.map((item, index) => (
                        <Cell key={item.source} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip content={<ChartTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-1.5">
                {sourceData.map((item, index) => (
                  <div key={item.source} className="flex items-center justify-between text-[11px]">
                    <span className="flex items-center gap-2 text-mist">
                      <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: COLORS[index % COLORS.length] }} />
                      {item.source} ({item.samples})
                    </span>
                    <span className="font-mono text-ice/85">{formatLitres(item.volume_l, 1)}</span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <p className="mt-6 text-xs text-mist">No samples yet.</p>
          )}
        </div>

        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="eyebrow">Session reports</p>
              <h2 className="mt-1 font-display text-base font-semibold">Downloadable PDF audit</h2>
            </div>
            <FileText size={16} className="text-cyan/70" />
          </div>
          <div className="mt-4 space-y-2">
            {(sessions.data || []).slice(0, 6).map((session) => (
              <div key={session.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/[0.07] bg-white/[0.02] px-3.5 py-3">
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-mono text-[11px] text-ice">{session.session_code}</p>
                    <DecisionBadge decision={session.decision} short />
                  </div>
                  <p className="mt-1 text-[10px] text-mist/60">
                    {session.source} · {formatDateTime(session.started_at)} ·{" "}
                    {formatLitres(session.final?.volume_l, 1)} treated
                  </p>
                </div>
                <button
                  className="btn-ghost btn-sm"
                  onClick={() => downloadReport(session)}
                  disabled={busyId === session.id}
                >
                  {busyId === session.id ? <Loader2 size={12} className="animate-spin" /> : <Download size={12} />}
                  PDF
                </button>
              </div>
            ))}
          </div>
          <Link to="/app/history" className="btn-secondary mt-3 w-full text-xs">
            <ChartSpline size={13} /> Full session history
          </Link>
        </div>
      </div>

      <div className="card">
        <p className="eyebrow">Irrigation events</p>
        <h2 className="mt-1 font-display text-base font-semibold">Recorded simulated applications</h2>
        <div className="table-wrap mt-4">
          <table className="data-table min-w-[600px]">
            <thead>
              <tr>
                <th>Date</th>
                <th>Session</th>
                <th>Soil moisture</th>
                <th>Requirement</th>
                <th>Applied</th>
                <th>Coverage</th>
              </tr>
            </thead>
            <tbody>
              {(records.data || []).map((record) => (
                <tr key={record.id}>
                  <td className="text-xs">{formatDateTime(record.created_at)}</td>
                  <td className="font-mono text-xs">{record.session_code}</td>
                  <td className="font-mono text-xs">{formatNumber(record.soil_moisture_pct, 0)}%</td>
                  <td className="font-mono text-xs">{formatLitres(record.requirement_l, 1)}</td>
                  <td className="font-mono text-xs text-aqua">{formatLitres(record.applied_l, 1)}</td>
                  <td className="text-xs">
                    {record.requirement_l
                      ? `${formatNumber((record.applied_l / record.requirement_l) * 100, 0)}%`
                      : "—"}
                  </td>
                </tr>
              ))}
              {!(records.data || []).length && (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-xs text-mist">
                    No irrigation events recorded. {""}
                    <Link to="/app/irrigation" className="text-cyan hover:underline">
                      Run the simulator
                    </Link>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="rounded-xl border border-amber-400/20 bg-amber-400/[0.04] p-4">
        <p className="flex items-center gap-2 text-[11px] font-medium text-amber-300">
          <ArrowDownToLine size={12} /> Reporting disclaimer
        </p>
        <p className="mt-1.5 text-[10px] leading-relaxed text-mist/70">
          All totals are simulation outputs derived from user-entered samples and configurable
          treatment assumptions. Water savings are internal model values, not metered utility
          savings, and PDF reports are not compliance documents.
        </p>
      </div>
    </div>
  );
}
