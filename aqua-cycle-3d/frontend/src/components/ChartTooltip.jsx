export default function ChartTooltip({ active, payload, label, unit = "L" }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-cyan/25 bg-abyss/95 px-3.5 py-2.5 text-xs shadow-glow backdrop-blur-xl">
      <p className="mb-1.5 font-medium text-ice">{label}</p>
      {payload.map((entry) => (
        <p key={entry.dataKey || entry.name} className="flex items-center gap-2 text-mist">
          <span
            className="h-1.5 w-1.5 rounded-full"
            style={{ backgroundColor: entry.color || entry.stroke || "#00D9FF" }}
          />
          <span>{entry.name}:</span>
          <span className="font-mono text-ice">
            {typeof entry.value === "number" ? entry.value.toLocaleString() : entry.value}
            {unit ? ` ${unit}` : ""}
          </span>
        </p>
      ))}
    </div>
  );
}
