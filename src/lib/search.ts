export type SearchItem = { kind: "repair" | "brand" | "model"; label: string; href: string; aliases: string[] };

const synonyms: Record<string, string> = {
  hst: "hydrostatic transmission",
  hydro: "hydrostatic transmission",
  injecter: "injectors",
  injector: "injectors",
  jd: "john deere",
  deere: "john deere",
};

export function modelSlug(model: string): string {
  return model.toLowerCase().replace(/[^a-z0-9]+/g, "").slice(0, 40);
}

export function modelSearchItems(rows: { brand: string; brandSlug: string; model: string | null }[], keys?: ReadonlySet<string>): SearchItem[] {
  const seen = new Set<string>();
  const items: SearchItem[] = [];
  for (const row of rows) {
    const model = row.model?.trim();
    if (!model || row.brandSlug === "unknown") continue;
    const slug = modelSlug(model);
    const key = `${row.brandSlug}:${slug}`;
    if (!slug || seen.has(key)) continue;
    if (keys && !keys.has(row.brandSlug + "/" + slug)) continue;
    seen.add(key);
    items.push({
      kind: "model",
      label: `${row.brand} ${model}`,
      href: `/${row.brandSlug}/model/${slug}`,
      aliases: [slug, model.toLowerCase()],
    });
  }
  return items;
}

export function expandQuery(raw: string): string {
  return raw
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .map((token) => synonyms[token] ?? token)
    .join(" ");
}

function distance(left: string, right: string): number {
  const rows = Array.from({ length: left.length + 1 }, (_, index) => index);
  for (let i = 1; i <= right.length; i += 1) {
    let previous = i - 1;
    rows[0] = i;
    for (let j = 1; j <= left.length; j += 1) {
      const current = left[j - 1] === right[i - 1] ? previous : Math.min(previous, rows[j], rows[j - 1]) + 1;
      previous = rows[j];
      rows[j] = current;
    }
  }
  return rows[left.length] ?? right.length;
}

export function rankSearch(raw: string, items: SearchItem[]): SearchItem[] {
  const query = expandQuery(raw);
  if (!query) return items.slice(0, 6);
  const tokens = query.split(/\s+/);
  const scored = items
    .map((item) => {
      const haystack = `${item.label} ${item.aliases.join(" ")}`.toLowerCase();
      let score = 0;
      for (const token of tokens) {
        if (haystack.includes(token)) score += 3;
        else if (token.length >= 5) {
          const words = haystack.split(/\s+/);
          if (words.some((word) => distance(token, word) <= 1)) score += 2;
        }
      }
      if (/\d/.test(query) && haystack.includes(query.replace(/\s+/g, ""))) score += 4;
      return { item, score };
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score || a.item.label.localeCompare(b.item.label));
  return scored.slice(0, 6).map((entry) => entry.item);
}
