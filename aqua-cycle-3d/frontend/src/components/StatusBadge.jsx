import { BadgeCheck, Beaker, Cpu, ShieldAlert, ShieldCheck, TriangleAlert } from "lucide-react";
import { DECISION_META, IRRIGATION_STATUS } from "../lib/constants";

export function DataBadge({ simulated = false, label }) {
  if (simulated) {
    return (
      <span className="chip border-cyan/25 bg-cyan/10 text-cyan" title="Model output, not a measured value">
        <Cpu size={11} /> {label || "Simulated"}
      </span>
    );
  }
  return (
    <span className="chip border-aqua/25 bg-aqua/10 text-aqua" title="Value entered from a physical measurement">
      <Beaker size={11} /> {label || "Measured"}
    </span>
  );
}

const DECISION_ICON = {
  permitted: ShieldCheck,
  postponed: ShieldAlert,
  further_treatment: TriangleAlert,
  diversion: ShieldAlert,
};

export function DecisionBadge({ decision, short = false, label }) {
  const meta = DECISION_META[decision] || {
    label: decision || "Not evaluated",
    full: decision || "Not evaluated",
    chip: "chip-muted",
  };
  const Icon = DECISION_ICON[decision] || BadgeCheck;
  return (
    <span className={meta.chip} title={meta.full}>
      <Icon size={11} />
      {label || (short ? meta.label : meta.label)}
    </span>
  );
}

export function IrrigationBadge({ status }) {
  const meta = IRRIGATION_STATUS[status] || { label: status || "—", chip: "chip-muted" };
  return <span className={meta.chip}>{meta.label}</span>;
}
