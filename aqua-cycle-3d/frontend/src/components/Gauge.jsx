import { motion } from "framer-motion";

const TONE = {
  good: "#00FFC6",
  warn: "#FBBF24",
  bad: "#F87171",
  neutral: "#00D9FF",
};

export default function Gauge({
  value,
  min = 0,
  max = 100,
  label,
  unit = "",
  tone = "neutral",
  digits = 1,
  size = 132,
  hint,
}) {
  const safe = Number.isFinite(Number(value)) ? Number(value) : 0;
  const ratio = Math.min(1, Math.max(0, (safe - min) / (max - min || 1)));
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const color = TONE[tone] || TONE.neutral;

  return (
    <div className="flex flex-col items-center text-center">
      <div className="relative" style={{ width: size, height: size }}>
        <svg viewBox="0 0 140 140" className="h-full w-full -rotate-90">
          <circle cx="70" cy="70" r={radius} fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth="9" />
          <circle
            cx="70"
            cy="70"
            r={radius - 10}
            fill="none"
            stroke="rgba(0,217,255,0.06)"
            strokeWidth="1"
            strokeDasharray="1 7"
          />
          <motion.circle
            cx="70"
            cy="70"
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth="9"
            strokeLinecap="round"
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset: circumference * (1 - ratio) }}
            transition={{ duration: 1.1, ease: "easeOut" }}
            style={{ filter: `drop-shadow(0 0 6px ${color}66)` }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-display text-2xl font-semibold text-ice" style={{ color }}>
            {Number.isFinite(Number(value)) ? Number(value).toFixed(digits) : "—"}
          </span>
          <span className="text-[10px] uppercase tracking-wider text-mist/70">{unit || label}</span>
        </div>
      </div>
      <p className="mt-2 text-xs font-medium text-ice/85">{label}</p>
      {hint && <p className="mt-0.5 text-[10px] text-mist/60">{hint}</p>}
    </div>
  );
}
