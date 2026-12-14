/**
 * Repair-or-replace rules of thumb. Plain guidance, not financial advice.
 * The only fixed numbers are the two rule-of-thumb lines (a quarter and a half of the tractor's value);
 * everything else comes from the owner's inputs or our real prices.
 */

export type RepairStat = { slug: string; label: string; count: number; low: number; high: number; typical: number | null; p25: number | null; p75: number | null };

export type CalcInput = {
  value: number;
  quote: number;
  yearOrAge?: number | null;
  hours?: number | null;
  stat?: RepairStat | null;
  scope?: string | null;
  nowYear: number;
};

export type Verdict = "repair" | "close" | "price-replace" | "over";

export type CalcResult = { verdict: Verdict; headline: string; share: number; shareText: string; reasons: string[]; quoteVsData: "high" | "above" | "usual" | "below" | "low" | null };

export const RULE_REPAIR = 0.25;
export const RULE_REPLACE = 0.5;

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
export function dollars(value: number): string {
  return usd.format(value);
}

/** "$4,500", "4500", "4.5k" -> 4500. Returns null for anything that is not a positive amount. */
export function parseAmount(raw: string | null | undefined): number | null {
  if (!raw) return null;
  const text = raw.toLowerCase().replace(/[$,\s]/g, "");
  const match = /^(\d+(?:\.\d+)?)(k)?$/.exec(text);
  if (!match) return null;
  const value = Number(match[1]) * (match[2] ? 1000 : 1);
  return Number.isFinite(value) && value > 0 ? Math.round(value) : null;
}

/** A year (1950-now) becomes an age; a small number is already an age. */
export function ageFrom(yearOrAge: number | null | undefined, nowYear: number): number | null {
  if (yearOrAge == null || !Number.isFinite(yearOrAge) || yearOrAge < 0) return null;
  if (yearOrAge >= 1900 && yearOrAge <= nowYear) return nowYear - Math.round(yearOrAge);
  if (yearOrAge < 100) return Math.round(yearOrAge);
  return null;
}

function percentText(share: number): string {
  const pct = share * 100;
  if (pct < 1) return "less than 1%";
  return "about " + Math.round(pct) + "%";
}

export function judge(input: CalcInput): CalcResult {
  const share = input.quote / input.value;
  const shareText = percentText(share);
  const verdict: Verdict = share >= 1 ? "over" : share > RULE_REPLACE ? "price-replace" : share >= RULE_REPAIR ? "close" : "repair";
  const headline = {
    repair: "Repairing looks like the better deal.",
    close: "It's a close call. Look a little harder before you decide.",
    "price-replace": "Price out a replacement before you say yes.",
    over: "The repair costs more than the tractor is worth.",
  }[verdict];
  const reasons: string[] = [];
  reasons.push(
    "The quote (" + dollars(input.quote) + ") is " + shareText + " of what you think the tractor is worth (" + dollars(input.value) + "). " +
      (verdict === "repair"
        ? "That is under a quarter of its value, where fixing it usually makes sense."
        : verdict === "close"
          ? "That is between a quarter and a half of its value, where it comes down to the tractor's condition and how much you rely on it."
          : verdict === "price-replace"
            ? "That is over half its value, so it is worth seeing what a replacement would cost before you commit."
            : "Unless the tractor is hard to replace or worth more to you than its sale price, replacing it is worth a serious look."),
  );
  let quoteVsData: CalcResult["quoteVsData"] = null;
  const stat = input.stat;
  if (stat && stat.count > 0) {
    const where = stat.label.toLowerCase() + (input.scope ? " on " + input.scope + " tractors" : " across all brands");
    const many = stat.count === 1 ? "1 price" : stat.count + " prices";
    if (input.quote > stat.high) {
      quoteVsData = "high";
      reasons.push("Your quote is higher than every " + where + " price we have (" + many + ", highest " + dollars(stat.high) + "). Ask what is included, and a second quote could change the answer.");
    } else if (input.quote < stat.low) {
      quoteVsData = "low";
      reasons.push("Your quote is lower than every " + where + " price we have (" + many + ", lowest " + dollars(stat.low) + "). Good news if it covers the whole job, so check it does.");
    } else if (stat.typical !== null && stat.p25 !== null && stat.p75 !== null) {
      const band = dollars(stat.p25) + "–" + dollars(stat.p75);
      if (input.quote > stat.p75) {
        quoteVsData = "above";
        reasons.push("Your quote is above where most owners landed for " + where + " (" + band + ", typical " + dollars(stat.typical) + ", from " + many + "). A second quote may be worth it.");
      } else if (input.quote < stat.p25) {
        quoteVsData = "below";
        reasons.push("Your quote is below where most owners landed for " + where + " (" + band + ", typical " + dollars(stat.typical) + ", from " + many + ").");
      } else {
        quoteVsData = "usual";
        reasons.push("Your quote is in the usual range for " + where + " (" + band + ", typical " + dollars(stat.typical) + ", from " + many + ").");
      }
    } else {
      quoteVsData = "usual";
      reasons.push("We only have " + many + " for " + where + ", from " + dollars(stat.low) + " to " + dollars(stat.high) + ". Your quote is inside that range, but that is too few prices to call anything typical.");
    }
  }
  const age = ageFrom(input.yearOrAge, input.nowYear);
  const hours = input.hours && input.hours > 0 ? Math.round(input.hours) : null;
  if (age !== null || hours !== null) {
    const ageText = age !== null ? (age === 1 ? "about 1 year old" : "about " + age + " years old") : null;
    const hoursText = hours !== null ? hours.toLocaleString("en-US") + " hours" : null;
    const what = ageText && hoursText ? "is " + ageText + " with " + hoursText : ageText ? "is " + ageText : "has " + hoursText;
    reasons.push("Your tractor " + what + ". We don't score age or hours, because condition matters more than the number. If other big repairs look likely soon, add them to the quote and run it again.");
  }
  reasons.push("The answer leans on the value you entered. Check it against what similar tractors sell for near you.");
  return { verdict, headline, share, shareText, reasons, quoteVsData };
}
