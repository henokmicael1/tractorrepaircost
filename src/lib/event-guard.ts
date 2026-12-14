/** Preview and staging Workers live on workers.dev and must never be indexed. Production hosts never match. */
export function isStagingHost(host: string): boolean {
  return host.toLowerCase().split(":")[0].endsWith(".workers.dev");
}

const botPattern = /bot|crawl|spider|headless|playwright|curl|python|lighthouse/i;

/** True when this visitor should not be counted. Cubot phones contain "bot" and still count. */
export function skipEvent(input: { userAgent: string | null; testHeader: string | null; verifiedBot: boolean; prefetch?: boolean }): boolean {
  if (input.testHeader === "1") return true;
  // A link prefetch is the browser loading the page early, not a person opening it.
  if (input.prefetch) return true;
  if (input.verifiedBot) return true;
  const agent = (input.userAgent ?? "").replace(/cubot/gi, "");
  return botPattern.test(agent);
}

type CfBot = { botManagement?: { verifiedBot?: boolean }; verifiedBotCategory?: string };

export function verifiedBotFromCf(cf: CfBot | null | undefined): boolean {
  return Boolean(cf?.botManagement?.verifiedBot || cf?.verifiedBotCategory);
}
