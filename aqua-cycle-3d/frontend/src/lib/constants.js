export const WATER_SOURCES = ["Bathroom", "Wash basin", "Laundry", "Kitchen"];

export const SOURCE_META = {
  Bathroom: { tint: "text-cyan", label: "Bathroom" },
  "Wash basin": { tint: "text-aqua", label: "Wash basin" },
  Laundry: { tint: "text-sky-300", label: "Laundry" },
  Kitchen: { tint: "text-amber-300", label: "Kitchen" },
};

export const STAGES = [
  {
    key: "collection",
    order: 1,
    name: "Greywater Collection",
    short: "Collection",
    icon: "droplets",
    summary: "Measured greywater enters the equalisation tank and the baseline sample values are locked in.",
  },
  {
    key: "screening",
    order: 2,
    name: "Screening & Grease Trap",
    short: "Screening",
    icon: "filter",
    summary: "Hair, lint, food debris and fats are separated before the water can reach the filters.",
  },
  {
    key: "sedimentation",
    order: 3,
    name: "Sedimentation",
    short: "Settling",
    icon: "layers",
    summary: "Gravity settling removes suspended solids; a sludge layer is drawn off the tank floor.",
  },
  {
    key: "sand_filtration",
    order: 4,
    name: "Sand Filtration",
    short: "Sand filter",
    icon: "mountain",
    summary: "Graded gravel and sand beds trap the remaining suspended particles.",
  },
  {
    key: "carbon_filtration",
    order: 5,
    name: "Activated Carbon",
    short: "Carbon",
    icon: "sparkles",
    summary: "Granular activated carbon adsorbs dissolved organics, odour and colour.",
  },
  {
    key: "disinfection",
    order: 6,
    name: "UV Disinfection",
    short: "UV",
    icon: "sun",
    summary: "A simulated UV dose produces a calculated log-reduction; it is not a pathogen test.",
  },
  {
    key: "quality_monitoring",
    order: 7,
    name: "Quality Monitoring",
    short: "Monitor",
    icon: "activity",
    summary: "Simulated pH, TDS and turbidity are read from the model, not from physical sensors.",
  },
  {
    key: "storage",
    order: 8,
    name: "Treated Water Storage",
    short: "Storage",
    icon: "database",
    summary: "Treated water is held in a covered tank before the irrigation decision is applied.",
  },
];

export const DECISION_META = {
  permitted: {
    label: "IRRIGATION PERMITTED",
    full: "IRRIGATION PERMITTED UNDER CONFIGURED CRITERIA",
    chip: "chip-aqua",
    tone: "text-aqua",
    border: "border-aqua/30",
    bg: "bg-aqua/[0.06]",
    dot: "bg-aqua",
    ring: "shadow-glow-aqua",
  },
  postponed: {
    label: "POSTPONE IRRIGATION",
    full: "IRRIGATION POSTPONED — SOIL MOISTURE SUFFICIENT",
    chip: "chip-cyan",
    tone: "text-cyan",
    border: "border-cyan/30",
    bg: "bg-cyan/[0.06]",
    dot: "bg-cyan",
    ring: "shadow-glow",
  },
  further_treatment: {
    label: "FURTHER TREATMENT",
    full: "FURTHER TREATMENT RECOMMENDED",
    chip: "chip-warn",
    tone: "text-amber-300",
    border: "border-amber-400/30",
    bg: "bg-amber-400/[0.06]",
    dot: "bg-amber-400",
    ring: "",
  },
  diversion: {
    label: "DIVERSION REQUIRED",
    full: "DIVERSION REQUIRED",
    chip: "chip-danger",
    tone: "text-red-300",
    border: "border-red-400/30",
    bg: "bg-red-500/[0.06]",
    dot: "bg-red-400",
    ring: "",
  },
};

export const IRRIGATION_STATUS = {
  permitted: { label: "Irrigation permitted", chip: "chip-aqua" },
  insufficient: { label: "Partial coverage — low storage", chip: "chip-warn" },
  postponed: { label: "Postponed — soil is wet", chip: "chip-cyan" },
  blocked: { label: "Blocked by water quality", chip: "chip-danger" },
  not_required: { label: "No irrigation required", chip: "chip-muted" },
};

export const NAV_ITEMS = [
  { to: "/app/dashboard", label: "Dashboard", icon: "layout" },
  { to: "/app/samples", label: "Samples", icon: "flask" },
  { to: "/app/treatment", label: "3D Treatment", icon: "waves" },
  { to: "/app/quality", label: "Water Quality", icon: "gauge" },
  { to: "/app/decision", label: "Decision Engine", icon: "shield" },
  { to: "/app/irrigation", label: "Irrigation", icon: "sprout" },
  { to: "/app/analytics", label: "Analytics", icon: "chart" },
  { to: "/app/history", label: "History", icon: "history" },
  { to: "/app/about", label: "About Project", icon: "info" },
];

export const SIMULATION_DISCLAIMER =
  "Aqua Cycle 3D is a software simulation. Initial readings come from samples you enter; all post-treatment values are model outputs. No sensors are connected, no water is physically treated and no laboratory validation is performed.";

export const MODEL_NOTICE =
  "pH, TDS and turbidity screening does not establish microbiological safety. Simulated UV log-reduction is an assumption-based calculation, not a measured result.";
