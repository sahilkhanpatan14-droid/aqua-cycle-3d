import { motion } from "framer-motion";
import {
  Download,
  Eye,
  Filter,
  History,
  Loader2,
  Search,
  Trash2,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import EmptyState from "../components/EmptyState";
import ErrorPanel from "../components/ErrorPanel";
import Modal from "../components/Modal";
import PageLoader from "../components/Loader";
import PageHeader from "../components/PageHeader";
import { DecisionBadge } from "../components/StatusBadge";
import { useToast } from "../context/ToastContext";
import useAsync from "../hooks/useAsync";
import { api, downloadBlob } from "../lib/api";
import { WATER_SOURCES } from "../lib/constants";
import { formatDateTime, formatLitres, formatNumber } from "../lib/format";

export default function HistoryPage() {
  const { push } = useToast();
  const [source, setSource] = useState("");
  const [decision, setDecision] = useState("");
  const [search, setSearch] = useState("");
  const [deleting, setDeleting] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const sessions = useAsync(
    () => api.simulations.list({ limit: 100, source: source || undefined, decision: decision || undefined }),
    [source, decision]
  );

  const list = useMemo(() => {
    const items = sessions.data || [];
    if (!search.trim()) return items;
    const query = search.toLowerCase();
    return items.filter(
      (item) =>
        item.session_code?.toLowerCase().includes(query) ||
        item.sample_code?.toLowerCase().includes(query) ||
        item.source?.toLowerCase().includes(query)
    );
  }, [sessions.data, search]);

  const download = async (session) => {
    setBusyId(session.id);
    try {
      const { blob, filename } = await api.simulations.report(session.id);
      downloadBlob(blob, filename);
      push("PDF report downloaded.", "success");
    } catch (caught) {
      push(caught.message, "error");
    } finally {
      setBusyId(null);
    }
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    setDeleteBusy(true);
    try {
      await api.simulations.remove(deleting.id);
      push("Treatment session deleted.", "success");
      setDeleting(null);
      sessions.reload();
    } catch (caught) {
      push(caught.message, "error");
    } finally {
      setDeleteBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Records"
        title="Treatment history."
        description="Every session is an immutable audit trail: measured initial values, simulated stage results, the decision and its reasons."
        actions={
          <Link to="/app/treatment" className="btn-primary btn-sm">
            New simulation
          </Link>
        }
      />

      <div className="card">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end">
          <div className="flex-1">
            <label className="label">Search</label>
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-mist/50" />
              <input
                className="field pl-9"
                placeholder="Session ID, sample ID or source"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 lg:w-[360px]">
            <div>
              <label className="label">Source</label>
              <select className="field" value={source} onChange={(event) => setSource(event.target.value)}>
                <option value="">All sources</option>
                {WATER_SOURCES.map((item) => (
                  <option key={item} value={item}>{item}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Decision</label>
              <select className="field" value={decision} onChange={(event) => setDecision(event.target.value)}>
                <option value="">All decisions</option>
                <option value="permitted">Permitted</option>
                <option value="postponed">Postponed</option>
                <option value="further_treatment">Further treatment</option>
                <option value="diversion">Diversion</option>
              </select>
            </div>
          </div>
          <button
            className="btn-ghost btn-sm"
            onClick={() => {
              setSearch("");
              setSource("");
              setDecision("");
            }}
          >
            <Filter size={12} /> Clear
          </button>
        </div>
      </div>

      {sessions.loading && <PageLoader label="Loading session history…" />}
      {sessions.error && <ErrorPanel message={sessions.error} onRetry={sessions.reload} />}

      {!sessions.loading && !sessions.error && list.length === 0 && (
        <EmptyState
          icon={History}
          title="No sessions match"
          description={
            sessions.data?.length
              ? "Adjust the filters to see more results."
              : "Run the treatment simulator to create your first record."
          }
          action={
            <Link to="/app/treatment" className="btn-primary btn-sm">
              Open the 3D plant
            </Link>
          }
        />
      )}

      {list.length > 0 && (
        <div className="card p-0">
          <div className="flex items-center justify-between px-5 py-4">
            <p className="eyebrow">{list.length} session(s)</p>
            <p className="text-[10px] text-mist/50">Newest first</p>
          </div>
          <div className="table-wrap rounded-t-none border-x-0 border-b-0">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Session</th>
                  <th>Sample</th>
                  <th>Initial quality</th>
                  <th>Final (simulated)</th>
                  <th>Decision</th>
                  <th>Volume</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {list.map((session, index) => (
                  <motion.tr
                    key={session.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: Math.min(index * 0.02, 0.2) }}
                  >
                    <td>
                      <Link to={`/app/treatment/${session.id}`} className="font-mono text-xs text-cyan hover:underline">
                        {session.session_code}
                      </Link>
                      <p className="mt-0.5 text-[10px] text-mist/55">{formatDateTime(session.started_at)}</p>
                    </td>
                    <td>
                      <p className="font-mono text-xs">{session.sample_code}</p>
                      <p className="text-[10px] text-mist/55">
                        {session.source}
                        {session.is_demo ? " · demo" : ""}
                      </p>
                    </td>
                    <td className="font-mono text-[11px] text-mist">
                      pH {formatNumber(session.initial?.ph, 2)}
                      <br />
                      {formatNumber(session.initial?.turbidity_ntu, 1)} NTU
                    </td>
                    <td className="font-mono text-[11px]">
                      pH <span className="text-aqua">{formatNumber(session.final?.ph, 2)}</span>
                      <br />
                      <span className="text-aqua">{formatNumber(session.final?.turbidity_ntu, 1)}</span> NTU
                    </td>
                    <td><DecisionBadge decision={session.decision} short /></td>
                    <td className="font-mono text-[11px]">
                      {formatLitres(session.sample_volume_l, 1)}
                      <p className="text-[10px] text-mist/50">in</p>
                    </td>
                    <td>
                      <div className="flex items-center justify-end gap-1">
                        <Link
                          to={`/app/quality/${session.id}`}
                          className="rounded-lg border border-white/10 p-1.5 text-mist transition hover:border-cyan/40 hover:text-cyan"
                          aria-label={`Inspect ${session.session_code}`}
                        >
                          <Eye size={13} />
                        </Link>
                        <button
                          onClick={() => download(session)}
                          disabled={busyId === session.id}
                          className="rounded-lg border border-white/10 p-1.5 text-mist transition hover:border-cyan/40 hover:text-cyan"
                          aria-label={`Download report for ${session.session_code}`}
                        >
                          {busyId === session.id ? <Loader2 size={13} className="animate-spin" /> : <Download size={13} />}
                        </button>
                        <button
                          onClick={() => setDeleting(session)}
                          className="rounded-lg border border-white/10 p-1.5 text-mist transition hover:border-red-400/40 hover:text-red-300"
                          aria-label={`Delete ${session.session_code}`}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        title="Delete treatment session?"
        subtitle="The sample, its measured values and any other sessions are kept. This session's report will no longer be downloadable."
        footer={
          <div className="flex justify-end gap-2">
            <button className="btn-ghost" onClick={() => setDeleting(null)}>Cancel</button>
            <button className="btn-danger" onClick={confirmDelete} disabled={deleteBusy}>
              {deleteBusy ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />} Delete session
            </button>
          </div>
        }
      >
        {deleting && (
          <div className="rounded-xl border border-white/10 bg-white/[0.025] p-4 text-sm">
            <p className="font-mono text-xs text-ice">{deleting.session_code}</p>
            <p className="mt-1 text-[12px] text-mist">
              {deleting.source} · {formatDateTime(deleting.started_at)} ·{" "}
              {formatLitres(deleting.final?.volume_l, 1)} treated
            </p>
          </div>
        )}
      </Modal>
    </div>
  );
}
