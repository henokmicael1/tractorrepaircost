/** Original mark: a price range with one tick. Not a maker's badge. */
export function Mark({ size = 32, light = false }: { size?: number; light?: boolean }) {
  const tile = light ? "#1D5A67" : "#1D5A67";
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden className="shrink-0">
      <rect width="32" height="32" rx="6" fill={tile} />
      <path d="M7 21h18" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
      <path d="M9 17.5h9" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
      <path d="M19 13v10" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
