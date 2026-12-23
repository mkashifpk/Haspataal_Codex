const paths = {
  add: "M12 5v14M5 12h14",
  alert: "M12 3 2 21h20L12 3zM12 9v5m0 3h.01",
  arrowDown: "M12 4v16m-6-6 6 6 6-6",
  arrowLeft: "M20 12H4m6-6-6 6 6 6",
  arrowRight: "M4 12h16m-6-6 6 6-6 6",
  bell: "M18 8a6 6 0 0 0-12 0v6l-2 3h16l-2-3zM10 21h4",
  bed: "M3 21V7m0 10h18v4M3 11h18v6M6 11V7h5v4",
  blood: "M12 2S4 11 4 15a8 8 0 0 0 16 0c0-4-8-13-8-13zM8 15a4 4 0 0 0 4 4",
  book: "M12 5C8 2 5 2 2 3v16c3-1 6-1 10 2 4-3 7-3 10-2V3c-3-1-6-1-10 2zM12 5v16",
  briefcase: "M3 7h18v13H3zM8 7V3h8v4M3 12h18m-11 0v2h4v-2",
  building: "M3 22h18M5 22V3h14v19M9 7h1m4 0h1M9 11h1m4 0h1M9 15h1m4 0h1M10 22v-3h4v3",
  calendar: "M3 5h18v16H3zM7 3v4m10-4v4M3 10h18M7 14h3m4 0h3M7 18h3",
  card: "M3 5h18v14H3zM3 10h18M6 15h5",
  chart: "M3 3v18h18M7 17v-5m5 5V8m5 9V4",
  chartDown: "M3 3v18h18M6 8l5 4 4-2 6 6m0-5v5h-5",
  chartUp: "M3 3v18h18M6 16l5-5 4 2 6-6m-5 0h5v5",
  check: "m4 12 5 5L20 6",
  chevronDown: "m5 9 7 7 7-7",
  chevronRight: "m9 5 7 7-7 7",
  chevronUp: "m5 15 7-7 7 7",
  clipboard: "M9 4H5v17h14V4h-4M9 2h6v5H9zM8 12h8m-8 5h8",
  clock: "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M12 6v6l4 2",
  close: "m6 6 12 12M18 6 6 18",
  circle: "M20 12a8 8 0 1 1-16 0 8 8 0 0 1 16 0",
  cross: "M12 3v18M4 9h16",
  document: "M5 3h10l4 4v14H5zM14 3v5h5M8 12h8m-8 4h6",
  download: "M12 3v12m-5-5 5 5 5-5M4 15v6h16v-6",
  edit: "M15 4 20 9M4 15 16 3a2 2 0 0 1 3 0l2 2a2 2 0 0 1 0 3L9 20l-6 1z",
  external: "M13 3h8v8m0-8L10 14M10 4H4v16h16v-6",
  eye: "M2 12s3-7 10-7 10 7 10 7-3 7-10 7S2 12 2 12zm13 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0",
  eyeOff: "m3 3 18 18M2 12s2-4 5-6m3-1c7-1 12 7 12 7s-2 4-5 6m-3 1C6 20 2 12 2 12",
  flag: "M5 22V3m0 1c4-4 10 4 14 0v10c-4 4-10-4-14 0",
  flask: "M9 3h6m-5 0v7L4 20h16l-6-10V3M8 15h8",
  folder: "M3 6h7l2 3h9v12H3z",
  gift: "M3 8h18v4H3zM5 12v9h14v-9m-7-4v13M12 8C2 8 5-1 12 8c7-9 10 0 0 0z",
  globe: "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M2 12h20M12 2c5 5 5 15 0 20-5-5-5-15 0-20z",
  heart: "M20 5a5 5 0 0 0-8 2 5 5 0 0 0-8-2c-3 3-1 7 1 9l7 7 7-7c2-2 4-6 1-9z",
  help: "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M9 9a3 3 0 1 1 5 2c-2 1-2 2-2 3m0 3h.01",
  hospital: "M3 22h18M5 22V4h14v18M9 10h6m-3-3v6m-2 9v-5h4v5",
  id: "M3 5h18v14H3zM10 10a2 2 0 1 1-4 0 2 2 0 0 1 4 0M5 16a3 3 0 0 1 6 0m3-6h4m-4 4h4",
  info: "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M12 11v6m0-10h.01",
  light: "M9 18h6m-5 3h4M8 15a6 6 0 1 1 8 0c-1 .8-1 1-1 2H9c0-1 0-1.2-1-2z",
  location: "M19 9c0 5-7 12-7 12S5 14 5 9a7 7 0 1 1 14 0zm-5 0a2 2 0 1 1-4 0 2 2 0 0 1 4 0",
  lock: "M5 10h14v11H5zM8 10V7a4 4 0 1 1 8 0v3m-4 4v3",
  logout: "M10 3H4v18h6m-1-9h12m-4-4 4 4-4 4",
  megaphone: "M3 9v6h5l11 4V5L8 9zM7 15l2 6h3l-2-5M22 9v6",
  minus: "M5 12h14",
  money: "M2 6h20v12H2zM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0M5 12h.01m14 0h.01",
  moon: "M20 15a9 9 0 0 1-11-11 9 9 0 1 0 11 11z",
  package: "M3 7l9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5m-9 5v10M7 4l10 6",
  paperclip: "m9 13 5-5a3 3 0 0 1 4 4l-8 8a5 5 0 0 1-7-7l9-9",
  phone: "M7 3H4c-1 0-2 1-2 3 1 8 8 15 16 16 2 0 3-1 3-2v-3l-6-3-2 3c-3-1-5-3-6-6l3-2z",
  pill: "M4 13 13 4a5 5 0 0 1 7 7l-9 9a5 5 0 0 1-7-7zm4-4 7 7",
  pin: "M10 12 4 20m5-15 10 10m-8-8 5 5 5-2-7-7-1 5m-4 1-4 4 6 6 4-4",
  play: "M8 5v14l11-7z",
  printer: "M6 8V3h12v5M6 17H3V8h18v9h-3M6 14h12v7H6zM17 11h.01",
  refresh: "M20 10a8 8 0 0 0-14-4L3 9m0-5v5h5m-4 5a8 8 0 0 0 14 4l3-3m0 5v-5h-5",
  reply: "M9 5 3 11l6 6m-6-6h11a6 6 0 0 1 6 6v2",
  save: "M3 3h15l3 3v15H3zM7 3v6h10V3M7 21v-7h10v7",
  scissors: "M10 9 21 3M10 15l11 6m-9-9-2-2m0 4 2-2M10 7a3 3 0 1 1-6 0 3 3 0 0 1 6 0zm0 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0",
  search: "M10 17a7 7 0 1 1 0-14 7 7 0 0 1 0 14m5-2 6 6",
  settings: "M12 3v3m0 12v3M3 12h3m12 0h3M6 6l2 2m8 8 2 2M6 18l2-2m8-8 2-2M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0",
  shield: "M12 2 3 6v6c0 5 9 10 9 10s9-5 9-10V6zM8 12l3 3 5-6",
  siren: "M6 17v-5a6 6 0 0 1 12 0v5M4 17h16v4H4zM12 2v2M4 5l2 2m14-2-2 2",
  spark: "M12 2l2 7 8 3-8 2-2 8-2-8-8-2 8-3z",
  star: "m12 3 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z",
  stethoscope: "M5 3v5a5 5 0 0 0 10 0V3M3 3h4m6 0h4m-7 10v3a5 5 0 0 0 10 0v-3m2-2a2 2 0 1 1-4 0 2 2 0 0 1 4 0",
  stop: "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M5 5l14 14",
  target: "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0m-5 0a5 5 0 1 1-10 0 5 5 0 0 1 10 0m-5 0h.01",
  timer: "M9 2h6m-3 0v3m5 2 2-2m2 8a9 9 0 1 1-18 0 9 9 0 0 1 18 0m-9-5v5l3 2",
  tool: "M14 7a5 5 0 0 0-6-5l3 3-3 3-3-3a5 5 0 0 0 6 6l8 9a2 2 0 0 0 3-3z",
  upload: "M12 16V3m-5 5 5-5 5 5M4 15v6h16v-6",
  user: "M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0M4 21v-2a8 6 0 0 1 16 0v2",
  users: "M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0M2 21v-2a7 6 0 0 1 14 0v2M17 3a4 4 0 0 1 0 8m2 3a5 5 0 0 1 3 5v2",
  zap: "m13 2-9 12h7l-1 8 10-12h-7z",
};

const statusColors = {
  statusSuccess: "#15803d",
  statusDanger: "#dc2626",
  statusWarning: "#a16207",
  statusInfo: "#2563eb",
  statusNeutral: "#64748b",
};

export type UiIconName = keyof typeof paths | keyof typeof statusColors;

export function UiIcon({ name, label }: { name: UiIconName; label?: string }) {
  const statusColor = statusColors[name as keyof typeof statusColors];
  return (
    <svg className="ui-icon" width="1em" height="1em" viewBox="0 0 24 24"
      fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round"
      strokeLinejoin="round" aria-hidden={label ? undefined : true}
      role={label ? "img" : undefined} aria-label={label} focusable="false">
      {statusColor
        ? <circle cx="12" cy="12" r="7" fill={statusColor} stroke="currentColor" />
        : <path d={paths[name as keyof typeof paths]} />}
    </svg>
  );
}
