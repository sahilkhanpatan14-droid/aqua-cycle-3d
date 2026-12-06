import { Layers } from "lucide-react";
import { formatDate } from "../lib/format";
import { DecisionBadge } from "./StatusBadge";

export default function SessionPicker({ sessions, value, onChange, label = "Treatment session" }) {
  return (
    <div className="card flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-3">
        <span className="grid h-9 w-9 place-items-center rounded-lg border border-cyan/25 bg-cyan/[0.08] text-cyan">
          <Layers size={16} />
        </span>
        <div>
          <label htmlFor="session-picker" className="label mb-0.5">{label}</label>
          <p className="text-[11px] text-mist/60">
            Select a simulated session to inspect its data.
          </p>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <select
          id="session-picker"
          className="field w-full py-2.5 text-xs sm:w-auto"
          value={value || ""}
          onChange={(event) => onChange(event.target.value)}
        >
          {sessions.map((session) => (
            <option key={session.id} value={session.id}>
              {session.session_code} · {session.source} · {formatDate(session.started_at)} ·{" "}
              {session.decision_label || "no decision"}
            </option>
          ))}
        </select>
        {sessions.find((session) => session.id === Number(value)) && (
          <DecisionBadge
            decision={sessions.find((session) => session.id === Number(value)).decision}
            short
          />
        )}
      </div>
    </div>
  );
}
