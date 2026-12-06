import { motion } from "framer-motion";

const ACCENTS = {
  cyan: "from-cyan/25 to-cyan/0 text-cyan",
  aqua: "from-aqua/25 to-aqua/0 text-aqua",
  teal: "from-turquoise/30 to-turquoise/0 text-turquoise",
  amber: "from-amber-400/25 to-amber-400/0 text-amber-300",
  red: "from-red-400/25 to-red-400/0 text-red-300",
  violet: "from-violet-400/25 to-violet-400/0 text-violet-300",
};

export default function StatCard({ icon: Icon, label, value, hint, accent = "cyan", delay = 0, badge }) {
  const accentClass = ACCENTS[accent] || ACCENTS.cyan;
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay }}
      className="card group relative overflow-hidden"
    >
      <div className="pointer-events-none absolute -right-8 -top-10 h-28 w-28 rounded-full bg-cyan/[0.05] blur-2xl transition group-hover:bg-cyan/[0.09]" />
      <div className="flex items-start justify-between gap-3">
        <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-mist/80">{label}</p>
        {Icon && (
          <span className={`grid h-9 w-9 place-items-center rounded-lg border border-white/10 bg-gradient-to-br ${accentClass}`}>
            <Icon size={16} />
          </span>
        )}
      </div>
      <p className="mt-4 font-display text-[26px] font-semibold leading-none text-ice">{value}</p>
      <div className="mt-2.5 flex items-center gap-2">
        {badge}
        {hint && <p className="text-[11px] text-mist/70">{hint}</p>}
      </div>
    </motion.div>
  );
}
