import { Activity, Droplets, FlaskConical } from "lucide-react";
import { motion } from "framer-motion";

const ROWS = [
  { key: "ph", label: "pH", icon: FlaskConical, unit: "", max: 14, digits: 2 },
  { key: "tds", label: "TDS", icon: Droplets, unit: "ppm", max: 1500, digits: 0 },
  { key: "turbidity", label: "Turbidity", icon: Activity, unit: "NTU", max: 400, digits: 1 },
];

export default function MiniGaugeStack({ initial, final, simulated = true }) {
  return (
    <div className="space-y-4">
      {ROWS.map((row, index) => {
        const start = Number(initial?.[row.key] ?? 0);
        const end = Number(final?.[row.key] ?? 0);
        const startPct = Math.min(100, (start / row.max) * 100);
        const endPct = Math.min(100, (end / row.max) * 100);
        return (
          <div key={row.key}>
            <div className="mb-1.5 flex items-center justify-between text-[11px]">
              <span className="flex items-center gap-1.5 text-mist">
                <row.icon size={12} className="text-cyan/70" />
                {row.label}
              </span>
              <span className="font-mono text-ice/80">
                {start.toFixed(row.digits)}
                <span className="mx-1 text-mist/50">→</span>
                <span className={simulated ? "text-aqua" : "text-ice"}>
                  {end.toFixed(row.digits)} {row.unit}
                </span>
              </span>
            </div>
            <div className="relative h-2 overflow-hidden rounded-full bg-white/[0.06]">
              <div
                className="absolute inset-y-0 left-0 rounded-full bg-cyan/20"
                style={{ width: `${startPct}%` }}
              />
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${endPct}%` }}
                transition={{ duration: 1, delay: 0.15 + index * 0.08 }}
                className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-cyan to-aqua"
                style={{ boxShadow: "0 0 12px rgba(0,217,255,0.5)" }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
