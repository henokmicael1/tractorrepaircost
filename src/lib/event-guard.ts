const botPattern = /bot|crawl|spider|headless|playwright|curl|python/i;

/** True when this visitor should not be counted. Cubot phones contain "bot" and still count. */
export function skipEvent(input: { userAgent: string | null; testHeader: string | null; verifiedBot: boolean }): boolean {
  if (input.testHeader === "1") return true;
  if (input.verifiedBot) return true;
  const agent = (input.userAgent ?? "").replace(/cubot/gi, "");
  return botPattern.test(agent);
}

type CfBot = { botManagement?: { verifiedBot?: boolean }; verifiedBotCategory?: string };

export function verifiedBotFromCf(cf: CfBot | null | undefined): boolean {
  return Boolean(cf?.botManagement?.verifiedBot || cf?.verifiedBotCategory);
}
