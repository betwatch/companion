// Kept free of overlay imports: wxt.config.ts loads the adapters in plain Node.
/** What the adapter actually found on the bookmaker page, for the user to check. */
export type BetslipResult = Readonly<{
  runnerName?: string;
  price?: number;
}>;

/** Reads a decimal price from bookmaker text such as "3.20", "$3.2" or "3.20 ▲". */
export function readPrice(text: string | null | undefined): number | undefined {
  const match = text?.match(/\d+(?:\.\d+)?/);
  const price = match == null ? Number.NaN : Number(match[0]);
  return Number.isFinite(price) && price > 1 ? price : undefined;
}

/** Reads fractional odds such as "11/2" as a decimal price, or a price already in decimals. */
export function readFraction(text: string | null | undefined): number | undefined {
  const match = text?.trim().match(/^(\d+)\/(\d+)$/);
  if (match == null) return readPrice(text);
  const price = Math.round((Number(match[1]) / Number(match[2]) + 1) * 100) / 100;
  return Number.isFinite(price) ? price : undefined;
}

/** Strips a leading "7." / "7 " runner number and any barrier suffix like "(4)". */
export function readRunnerName(text: string | null | undefined): string | undefined {
  const name = text?.replace(/\s+/g, ' ').replace(/^\s*\d+\.?\s+/, '').replace(/\s*\(\d+\)\s*$/, '').trim();
  return name ? name : undefined;
}
