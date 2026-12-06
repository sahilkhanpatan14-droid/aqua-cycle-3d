import { Droplets } from "lucide-react";

export default function EmptyState({ icon: Icon = Droplets, title, description, action, compact = false }) {
  return (
    <div
      className={`flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/10 bg-white/[0.015] px-6 text-center ${
        compact ? "py-10" : "py-16"
      }`}
    >
      <span className="mb-4 grid h-12 w-12 place-items-center rounded-full border border-cyan/20 bg-cyan/[0.07] text-cyan">
        <Icon size={20} />
      </span>
      <h3 className="font-display text-base font-semibold text-ice">{title}</h3>
      {description && <p className="mt-1.5 max-w-md text-sm text-mist">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
