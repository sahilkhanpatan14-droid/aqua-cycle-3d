import { motion } from "framer-motion";
import {
  AlertTriangle,
  ArrowRight,
  Beaker,
  CalendarClock,
  Check,
  Droplet,
  FlaskConical,
  GitCompareArrows,
  Loader2,
  Pencil,
  Play,
  Plus,
  ShowerHead,
  Sparkles,
  Trash2,
  UtensilsCrossed,
  WashingMachine,
  Waves,
} from "lucide-react";
import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import EmptyState from "../components/EmptyState";
import ErrorPanel from "../components/ErrorPanel";
import Modal from "../components/Modal";
import PageHeader from "../components/PageHeader";
import PageLoader from "../components/Loader";
import { DataBadge } from "../components/StatusBadge";
import { useToast } from "../context/ToastContext";
import useAsync from "../hooks/useAsync";
import { api } from "../lib/api";
import { SOURCE_META, WATER_SOURCES } from "../lib/constants";
import { formatDate, formatDateTime, formatNumber } from "../lib/format";

const SOURCE_ICONS = {
  Bathroom: ShowerHead,
  "Wash basin": Droplet,
  Laundry: WashingMachine,
  Kitchen: UtensilsCrossed,
};

const emptyForm = {
  source: "Bathroom",
  volume_l: "",
  ph: "",
  tds_ppm: "",
  turbidity_ntu: "",
  collected_at: "",
  notes: "",
};

function localDatetimeValue(date = new Date()) {
  const offset = date.getTimezoneOffset();
  const local = new Date(date.getTime() - offset * 60000);
  return local.toISOString().slice(0, 16);
}

function Field({ label, hint, error, children, required }) {
  return (
    <div>
      <label className="label">
        {label} {required && <span className="text-cyan">*</span>}
      </label>
      {children}
      {error ? (
        <p className="mt-1.5 flex items-center gap-1 text-[10px] text-red-300">
          <AlertTriangle size={10} /> {error}
        </p>
      ) : (
        hint && <p className="mt-1.5 text-[10px] text-mist/55">{hint}</p>
      )}
    </div>
  );
}

export default function SamplesPage() {
  const { push } = useToast();
  const navigate = useNavigate();
  const samples = useAsync(() => api.samples.list(), []);
  const [form, setForm] = useState({ ...emptyForm, collected_at: localDatetimeValue() });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [demoBusy, setDemoBusy] = useState(false);
  const [startingId, setStartingId] = useState(null);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [selected, setSelected] = useState([]);
  const [comparison, setComparison] = useState(null);
  const [compareBusy, setCompareBusy] = useState(false);

  const update = (field) => (event) => {
    setForm((current) => ({ ...current, [field]: event.target.value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  };

  const validate = () => {
    const next = {};
    if (!WATER_SOURCES.includes(form.source)) next.source = "Choose a valid water source.";
    const volume = Number(form.volume_l);
    if (!form.volume_l || Number.isNaN(volume) || volume <= 0 || volume > 5000) {
      next.volume_l = "Enter a volume between 0 and 5000 litres.";
    }
    const ph = Number(form.ph);
    if (form.ph === "" || Number.isNaN(ph) || ph < 0 || ph > 14) {
      next.ph = "pH must be between 0 and 14.";
    }
    const tds = Number(form.tds_ppm);
    if (form.tds_ppm === "" || Number.isNaN(tds) || tds < 0 || tds > 5000) {
      next.tds_ppm = "TDS must be between 0 and 5000 ppm.";
    }
    const turbidity = Number(form.turbidity_ntu);
    if (form.turbidity_ntu === "" || Number.isNaN(turbidity) || turbidity < 0 || turbidity > 4000) {
      next.turbidity_ntu = "Turbidity must be between 0 and 4000 NTU.";
    }
    if (form.collected_at) {
      const date = new Date(form.collected_at);
      if (date.getTime() > Date.now() + 5 * 60 * 1000) {
        next.collected_at = "Collection time cannot be in the future.";
      }
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const submit = async (event) => {
    event.preventDefault();
    if (!validate()) return;
    setSaving(true);
    try {
      await api.samples.create({
        source: form.source,
        volume_l: Number(form.volume_l),
        ph: Number(form.ph),
        tds_ppm: Number(form.tds_ppm),
        turbidity_ntu: Number(form.turbidity_ntu),
        collected_at: form.collected_at ? new Date(form.collected_at).toISOString() : null,
        notes: form.notes || null,
      });
      push("Sample registered with its measured initial values.", "success");
      setForm({ ...emptyForm, collected_at: localDatetimeValue() });
      samples.reload();
    } catch (caught) {
      push(caught.message, "error");
    } finally {
      setSaving(false);
    }
  };

  const generateDemo = async () => {
    setDemoBusy(true);
    try {
      await api.samples.demo();
      push("Demo sample created. It is flagged as demonstration data.", "success");
      samples.reload();
    } catch (caught) {
      push(caught.message, "error");
    } finally {
      setDemoBusy(false);
    }
  };

  const startSimulation = async (sample) => {
    setStartingId(sample.id);
    try {
      const session = await api.simulations.start(sample.id);
      navigate(`/app/treatment/${session.id}?autoplay=1`);
    } catch (caught) {
      push(caught.message, "error");
    } finally {
      setStartingId(null);
    }
  };

  const toggleCompare = (id) => {
    setSelected((current) => {
      if (current.includes(id)) return current.filter((item) => item !== id);
      if (current.length >= 4) {
        push("Compare up to four samples at a time.", "info");
        return current;
      }
      return [...current, id];
    });
  };

  const openCompare = async () => {
    if (selected.length < 2) return;
    setCompareBusy(true);
    try {
      const data = await api.samples.compare(selected);
      setComparison(data.samples);
    } catch (caught) {
      push(caught.message, "error");
    } finally {
      setCompareBusy(false);
    }
  };

  const saveEdit = async () => {
    if (!editing) return;
    setSaving(true);
    try {
      await api.samples.update(editing.id, {
        source: editing.source,
        volume_l: Number(editing.volume_l),
        ph: Number(editing.ph),
        tds_ppm: Number(editing.tds_ppm),
        turbidity_ntu: Number(editing.turbidity_ntu),
        notes: editing.notes || null,
      });
      push("Sample updated. Previous readings remain in the audit history.", "success");
      setEditing(null);
      samples.reload();
    } catch (caught) {
      push(caught.message, "error");
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    try {
      await api.samples.remove(deleting.id);
      push("Sample and its simulation history deleted.", "success");
      setDeleting(null);
      setSelected((current) => current.filter((id) => id !== deleting.id));
      samples.reload();
    } catch (caught) {
      push(caught.message, "error");
    }
  };

  const list = samples.data || [];
  const maxTurbidity = useMemo(
    () => Math.max(1, ...(comparison || []).map((item) => item.turbidity_ntu)),
    [comparison]
  );

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Step 1 · Sample registry"
        title="Collect, measure, register."
        description="Every simulation begins with a real greywater sample. Register what you measured — the backend uses these exact values as the treatment baseline and never overwrites them."
        actions={
          <>
            <button className="btn-ghost btn-sm" onClick={generateDemo} disabled={demoBusy}>
              <Sparkles size={13} /> {demoBusy ? "Generating…" : "Demo mode"}
            </button>
            <a href="#sample-form" className="btn-primary btn-sm">
              <Plus size={14} /> Add sample
            </a>
          </>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[0.92fr_1.08fr]">
        <div className="space-y-4">
          <form id="sample-form" onSubmit={submit} className="card scroll-mt-24" noValidate>
            <div className="flex items-start justify-between">
              <div>
                <p className="eyebrow">New measurement</p>
                <h2 className="mt-1 font-display text-lg font-semibold">Register greywater sample</h2>
              </div>
              <DataBadge />
            </div>

            <div className="mt-5">
              <label className="label">Water source <span className="text-cyan">*</span></label>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {WATER_SOURCES.map((source) => {
                  const Icon = SOURCE_ICONS[source];
                  const active = form.source === source;
                  return (
                    <button
                      type="button"
                      key={source}
                      onClick={() => setForm({ ...form, source })}
                      className={`flex flex-col items-center gap-1.5 rounded-xl border px-2 py-3 text-[11px] transition ${
                        active
                          ? "border-cyan/50 bg-cyan/[0.1] text-ice shadow-[0_0_20px_-8px_rgba(0,217,255,0.7)]"
                          : "border-white/10 bg-white/[0.02] text-mist hover:border-cyan/25"
                      }`}
                      aria-pressed={active}
                    >
                      <Icon size={16} className={active ? "text-cyan" : "text-mist/70"} />
                      {source}
                    </button>
                  );
                })}
              </div>
              {errors.source && <p className="mt-1.5 text-[10px] text-red-300">{errors.source}</p>}
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Field label="Sample volume" hint="Litres collected" error={errors.volume_l} required>
                <input
                  type="number"
                  inputMode="decimal"
                  step="0.1"
                  min="0"
                  max="5000"
                  className={`field ${errors.volume_l ? "field-error" : ""}`}
                  placeholder="e.g. 45"
                  value={form.volume_l}
                  onChange={update("volume_l")}
                  required
                />
              </Field>
              <Field label="Collection date & time" error={errors.collected_at}>
                <input
                  type="datetime-local"
                  className={`field ${errors.collected_at ? "field-error" : ""}`}
                  value={form.collected_at}
                  max={localDatetimeValue()}
                  onChange={update("collected_at")}
                />
              </Field>
              <Field label="pH" hint="Measured with a calibrated pH meter" error={errors.ph} required>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  max="14"
                  className={`field ${errors.ph ? "field-error" : ""}`}
                  placeholder="e.g. 6.8"
                  value={form.ph}
                  onChange={update("ph")}
                  required
                />
              </Field>
              <Field label="TDS" hint="Total dissolved solids, ppm" error={errors.tds_ppm} required>
                <input
                  type="number"
                  step="1"
                  min="0"
                  max="5000"
                  className={`field ${errors.tds_ppm ? "field-error" : ""}`}
                  placeholder="e.g. 420"
                  value={form.tds_ppm}
                  onChange={update("tds_ppm")}
                  required
                />
              </Field>
              <Field label="Turbidity" hint="Nephelometric turbidity units (NTU)" error={errors.turbidity_ntu} required>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  max="4000"
                  className={`field ${errors.turbidity_ntu ? "field-error" : ""}`}
                  placeholder="e.g. 95"
                  value={form.turbidity_ntu}
                  onChange={update("turbidity_ntu")}
                  required
                />
              </Field>
              <Field label="Notes (optional)" hint="Instrument, appearance, conditions">
                <input
                  type="text"
                  maxLength={1000}
                  className="field"
                  placeholder="e.g. handheld meter, cloudy"
                  value={form.notes}
                  onChange={update("notes")}
                />
              </Field>
            </div>

            <button type="submit" className="btn-primary mt-5 w-full" disabled={saving}>
              {saving ? (
                <>
                  <Loader2 size={15} className="animate-spin" /> Saving sample…
                </>
              ) : (
                <>
                  <Check size={15} /> Save measured sample
                </>
              )}
            </button>

            <p className="mt-3 flex items-start gap-1.5 text-[10px] leading-relaxed text-mist/55">
              <Beaker size={11} className="mt-0.5 shrink-0" />
              These four values are stored as measured data. Simulated results are written to a
              separate dataset.
            </p>
          </form>

          <div className="rounded-xl border border-cyan/15 bg-cyan/[0.04] p-4">
            <p className="flex items-center gap-2 text-[11px] font-medium text-cyan">
              <Sparkles size={12} /> Demo mode
            </p>
            <p className="mt-1.5 text-[11px] leading-relaxed text-mist/75">
              No sample at hand? Demo mode generates a realistic record flagged as demonstration
              data. Use it to explore the pipeline; do not treat it as a measurement.
            </p>
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="eyebrow">Registered samples</p>
              <h2 className="mt-1 font-display text-lg font-semibold">
                {list.length} sample{list.length === 1 ? "" : "s"} · select one to simulate
              </h2>
            </div>
            <div className="flex items-center gap-2">
              <button
                className="btn-secondary btn-sm"
                onClick={openCompare}
                disabled={selected.length < 2 || compareBusy}
              >
                <GitCompareArrows size={13} /> Compare ({selected.length})
              </button>
            </div>
          </div>

          {samples.loading && <PageLoader label="Loading samples…" />}
          {samples.error && <ErrorPanel message={samples.error} onRetry={samples.reload} />}

          {!samples.loading && !samples.error && list.length === 0 && (
            <EmptyState
              icon={FlaskConical}
              title="No samples registered yet"
              description="Add your first measured sample on the left, or generate a labelled demo sample."
              action={
                <button className="btn-secondary btn-sm" onClick={generateDemo} disabled={demoBusy}>
                  <Sparkles size={13} /> Generate demo sample
                </button>
              }
            />
          )}

          <div className="space-y-3">
            {list.map((sample, index) => {
              const Icon = SOURCE_ICONS[sample.source] || Droplet;
              const checked = selected.includes(sample.id);
              return (
                <motion.div
                  key={sample.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: Math.min(index * 0.04, 0.3) }}
                  className={`rounded-2xl border p-4 transition ${
                    checked
                      ? "border-cyan/40 bg-cyan/[0.05]"
                      : "border-white/[0.08] bg-white/[0.025] hover:border-cyan/25"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <label className="mt-0.5 flex cursor-pointer items-center gap-2">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleCompare(sample.id)}
                          className="h-3.5 w-3.5 accent-cyan"
                          aria-label={`Select ${sample.sample_code} for comparison`}
                        />
                      </label>
                      <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-white/10 bg-white/[0.04] ${SOURCE_META[sample.source]?.tint || "text-cyan"}`}>
                        <Icon size={16} />
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <p className="font-mono text-xs font-medium text-ice">{sample.sample_code}</p>
                          {sample.is_demo ? (
                            <span className="chip border-amber-400/25 bg-amber-400/10 text-amber-300">Demo</span>
                          ) : (
                            <DataBadge label="Measured" />
                          )}
                          {sample.session_count > 0 && (
                            <span className="chip-muted">{sample.session_count} session(s)</span>
                          )}
                        </div>
                        <p className="mt-1 text-[11px] text-mist">
                          {sample.source} · {formatNumber(sample.volume_l, 1)} L ·{" "}
                          {formatDateTime(sample.collected_at)}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => setEditing({ ...sample })}
                        className="rounded-lg border border-white/10 p-1.5 text-mist transition hover:border-cyan/40 hover:text-cyan"
                        aria-label={`Edit ${sample.sample_code}`}
                      >
                        <Pencil size={13} />
                      </button>
                      <button
                        onClick={() => setDeleting(sample)}
                        className="rounded-lg border border-white/10 p-1.5 text-mist transition hover:border-red-400/40 hover:text-red-300"
                        aria-label={`Delete ${sample.sample_code}`}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>

                  <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl bg-abyss/40 p-2.5 text-center">
                    {[
                      ["pH", formatNumber(sample.ph, 2)],
                      ["TDS", `${formatNumber(sample.tds_ppm)} ppm`],
                      ["Turbidity", `${formatNumber(sample.turbidity_ntu, 1)} NTU`],
                    ].map(([label, value]) => (
                      <div key={label}>
                        <p className="text-[9px] uppercase tracking-wider text-mist/50">{label}</p>
                        <p className="mt-0.5 font-mono text-[11px] text-ice/90">{value}</p>
                      </div>
                    ))}
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                    <p className="flex items-center gap-1 text-[10px] text-mist/50">
                      <CalendarClock size={10} /> Registered {formatDate(sample.created_at)}
                    </p>
                    <div className="flex gap-2">
                      {sample.latest_session_id && (
                        <button
                          className="btn-ghost btn-sm"
                          onClick={() => navigate(`/app/treatment/${sample.latest_session_id}`)}
                        >
                          <Waves size={12} /> Open last session
                        </button>
                      )}
                      <button
                        className="btn-primary btn-sm"
                        onClick={() => startSimulation(sample)}
                        disabled={startingId === sample.id}
                      >
                        {startingId === sample.id ? (
                          <Loader2 size={12} className="animate-spin" />
                        ) : (
                          <Play size={12} />
                        )}
                        Start 3D simulation
                      </button>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Edit modal */}
      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title="Edit sample measurements"
        subtitle="Editing creates a new measured-reading history entry; earlier values are kept."
        footer={
          <div className="flex justify-end gap-2">
            <button className="btn-ghost" onClick={() => setEditing(null)}>Cancel</button>
            <button className="btn-primary" onClick={saveEdit} disabled={saving}>
              {saving ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />} Save changes
            </button>
          </div>
        }
      >
        {editing && (
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label">Source</label>
              <select
                className="field"
                value={editing.source}
                onChange={(event) => setEditing({ ...editing, source: event.target.value })}
              >
                {WATER_SOURCES.map((source) => (
                  <option key={source} value={source}>{source}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Volume (L)</label>
              <input
                type="number"
                step="0.1"
                className="field"
                value={editing.volume_l}
                onChange={(event) => setEditing({ ...editing, volume_l: event.target.value })}
              />
            </div>
            <div>
              <label className="label">pH</label>
              <input
                type="number"
                step="0.01"
                className="field"
                value={editing.ph}
                onChange={(event) => setEditing({ ...editing, ph: event.target.value })}
              />
            </div>
            <div>
              <label className="label">TDS (ppm)</label>
              <input
                type="number"
                className="field"
                value={editing.tds_ppm}
                onChange={(event) => setEditing({ ...editing, tds_ppm: event.target.value })}
              />
            </div>
            <div>
              <label className="label">Turbidity (NTU)</label>
              <input
                type="number"
                step="0.1"
                className="field"
                value={editing.turbidity_ntu}
                onChange={(event) => setEditing({ ...editing, turbidity_ntu: event.target.value })}
              />
            </div>
            <div>
              <label className="label">Notes</label>
              <input
                type="text"
                className="field"
                value={editing.notes || ""}
                onChange={(event) => setEditing({ ...editing, notes: event.target.value })}
              />
            </div>
          </div>
        )}
      </Modal>

      {/* Delete confirmation */}
      <Modal
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        title="Delete sample?"
        subtitle="This also removes every treatment session created from it. This cannot be undone."
        footer={
          <div className="flex justify-end gap-2">
            <button className="btn-ghost" onClick={() => setDeleting(null)}>Keep sample</button>
            <button className="btn-danger" onClick={confirmDelete}>Delete permanently</button>
          </div>
        }
      >
        {deleting && (
          <p className="text-sm text-mist">
            <span className="font-mono text-ice">{deleting.sample_code}</span> · {deleting.source} ·{" "}
            {formatNumber(deleting.volume_l, 1)} L
          </p>
        )}
      </Modal>

      {/* Compare modal */}
      <Modal
        open={Boolean(comparison)}
        onClose={() => setComparison(null)}
        title="Sample comparison"
        subtitle="Measured initial values only — before any simulated treatment."
        width="max-w-3xl"
      >
        {comparison && (
          <div className="space-y-5">
            <div className="table-wrap">
              <table className="data-table min-w-[520px]">
                <thead>
                  <tr>
                    <th>Sample</th>
                    <th>Source</th>
                    <th>pH</th>
                    <th>TDS (ppm)</th>
                    <th>Turbidity (NTU)</th>
                    <th>Volume (L)</th>
                  </tr>
                </thead>
                <tbody>
                  {comparison.map((item) => (
                    <tr key={item.id}>
                      <td>
                        <p className="font-mono text-xs">{item.sample_code}</p>
                        {item.is_baseline && <p className="text-[9px] text-mist/50">baseline</p>}
                      </td>
                      <td className="text-xs">{item.source}</td>
                      <td className="font-mono text-xs">
                        {formatNumber(item.ph, 2)}
                        {!item.is_baseline && (
                          <span className="ml-1 text-[10px] text-mist/60">
                            {item.delta_vs_first.ph > 0 ? "+" : ""}{item.delta_vs_first.ph}
                          </span>
                        )}
                      </td>
                      <td className="font-mono text-xs">{formatNumber(item.tds_ppm)}</td>
                      <td className="font-mono text-xs">{formatNumber(item.turbidity_ntu, 1)}</td>
                      <td className="font-mono text-xs">{formatNumber(item.volume_l, 1)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div>
              <p className="mb-3 text-[11px] uppercase tracking-wider text-mist">Turbidity comparison</p>
              <div className="space-y-3">
                {comparison.map((item) => (
                  <div key={item.id}>
                    <div className="mb-1 flex justify-between text-[11px]">
                      <span className="text-mist">{item.sample_code}</span>
                      <span className="font-mono text-ice">{formatNumber(item.turbidity_ntu, 1)} NTU</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-white/[0.06]">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-cyan to-aqua"
                        style={{ width: `${(item.turbidity_ntu / maxTurbidity) * 100}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <p className="rounded-lg border border-white/10 bg-white/[0.03] p-3 text-[10px] leading-relaxed text-mist/70">
              Differences are computed against the first selected sample. Higher turbidity generally
              means a heavier particulate load for screening and filtration to remove.
            </p>
          </div>
        )}
      </Modal>
    </div>
  );
}
