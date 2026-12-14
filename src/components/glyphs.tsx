export function RepairGlyph({ slug, size = 32 }: { slug: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden className="shrink-0 text-ink">
      <path d={pathFor(slug)} stroke="currentColor" strokeWidth="1.75" strokeLinejoin="round" />
      <path d="M8 40h32" stroke="var(--brand-600)" strokeWidth="1.75" />
    </svg>
  );
}

function pathFor(slug: string): string {
  if (slug.includes("clutch")) return "M24 8a12 12 0 1 0 0 24 12 12 0 0 0 0-24Zm0 6v12";
  if (slug.includes("hydraulic") || slug.includes("loader")) return "M10 30h20l8-14H18zM14 30v6h8v-6";
  if (slug.includes("injector")) return "M16 8h16v8H16zM20 16v16M28 16v16M18 32h12";
  if (slug.includes("hydrostatic") || slug.includes("transmission")) return "M8 24h32M16 16v16M32 16v16M12 20h8M28 28h8";
  if (slug.includes("axle") || slug.includes("steer")) return "M8 28h32M16 28a6 6 0 1 0 0.1 0M32 28a6 6 0 1 0 0.1 0";
  if (slug.includes("emissions") || slug.includes("dpf")) return "M10 30c6-14 22-14 28 0M18 18h12M20 14h8";
  if (slug.includes("starter") || slug.includes("alternator")) return "M14 14h20v20H14zM24 14V8M24 34v6M14 24H8M40 24h-6";
  if (slug.includes("gasket")) return "M12 12h24v24H12zM18 18h12v12H18z";
  if (slug.includes("tire")) return "M24 10a14 14 0 1 0 0 28 14 14 0 0 0 0-28Zm0 6a8 8 0 1 0 0 16 8 8 0 0 0 0-16";
  if (slug.includes("engine")) return "M12 16h18v16H12zM30 20h6v8h-6M16 16v-4M22 16v-4M16 32v4";
  return "M10 34V18l14-8 14 8v16H10z";
}

export function BlueprintTractor() {
  return (
    <svg viewBox="0 0 640 360" className="pointer-events-none absolute inset-y-0 right-0 hidden h-full w-[46%] opacity-20 lg:block" aria-hidden>
      <g fill="none" stroke="#fff" strokeWidth="1.5">
        <path d="M120 250h220l40-70h80l30 70h50" />
        <circle cx="190" cy="250" r="42" />
        <circle cx="430" cy="250" r="28" />
        <path d="M250 180V120h70v60" />
        <path d="M80 190h90l30-50h40" />
        <path d="M150 140h70" />
        <path d="M220 140v-28M260 140v-40" />
        <text x="230" y="96" fill="#fff" stroke="none" fontSize="14">clutch</text>
        <text x="70" y="128" fill="#fff" stroke="none" fontSize="14">hydraulic</text>
        <text x="300" y="88" fill="#fff" stroke="none" fontSize="14">injector</text>
      </g>
    </svg>
  );
}
