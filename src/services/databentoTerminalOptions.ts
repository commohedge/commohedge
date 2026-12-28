export type TerminalOptionRow = {
  symbol: string;
  underlying: string;
  expiration: string;
  strike: number;
  right: "C" | "P";
};

export const MAX_OPTION_CONTRACTS = Number.POSITIVE_INFINITY;
export const OPTION_PRICE_BATCH = 2000;
export const TABLE_ROW_LIMIT = 200;

export type OptionRightFilter = "both" | "C" | "P";

export type OptionViewFilter = {
  underlying: string;
  expiration: string;
  right: OptionRightFilter;
  strikeMin: number | null;
  strikeMax: number | null;
};

export function matchesOptionFilter(row: TerminalOptionRow, filter: OptionViewFilter) {
  if (filter.underlying && row.underlying !== filter.underlying) return false;
  if (filter.expiration && row.expiration !== filter.expiration) return false;
  if (filter.right !== "both" && row.right !== filter.right) return false;
  if (filter.strikeMin != null && row.strike < filter.strikeMin) return false;
  if (filter.strikeMax != null && row.strike > filter.strikeMax) return false;
  return true;
}

export function symbolKey(symbol: string) {
  return symbol.replace(/\s+/g, " ").trim().toUpperCase();
}

export function strikeBand(forward: number, bandPct: number) {
  const pct = Number.isFinite(bandPct) ? Math.min(40, Math.max(5, bandPct)) : 15;
  return {
    pct,
    low: forward * (1 - pct / 100),
    high: forward * (1 + pct / 100),
  };
}

/** Bring strikes back onto the future's price scale when Databento units differ by a power of ten. */
export function strikeScale(strikes: number[], forward: number) {
  const usable = strikes.filter((strike) => strike > 0).sort((a, b) => a - b);
  if (!usable.length || !(forward > 0)) return 1;
  const median = usable[Math.floor(usable.length / 2)];
  const ratio = median / forward;
  if (ratio >= 0.2 && ratio <= 5) return 1;

  let best = 1;
  let bestGap = Math.abs(Math.log(ratio));
  for (const scale of [1e-9, 1e-6, 1e-3, 1e-2, 1e-1, 10, 100, 1e3, 1e6, 1e9]) {
    const gap = Math.abs(Math.log((median * scale) / forward));
    if (gap < bestGap) {
      best = scale;
      bestGap = gap;
    }
  }
  return bestGap < Math.log(5) ? best : 1;
}

export function normalizeOptionStrikes<T extends TerminalOptionRow>(
  options: T[],
  forwardByUnderlying: Map<string, number>,
): T[] {
  const scales = new Map<string, number>();
  const byUnderlying = new Map<string, number[]>();
  for (const row of options) {
    const list = byUnderlying.get(row.underlying) || [];
    list.push(row.strike);
    byUnderlying.set(row.underlying, list);
  }
  for (const [underlying, strikes] of byUnderlying) {
    scales.set(underlying, strikeScale(strikes, forwardByUnderlying.get(underlying) || 0));
  }
  return options.map((row) => {
    const scale = scales.get(row.underlying) || 1;
    return scale === 1 ? row : { ...row, strike: row.strike * scale };
  });
}

export function underlyingsWithOptions(
  futures: { symbol: string }[],
  priced: Set<string>,
  options: TerminalOptionRow[],
) {
  const counts = new Map<string, number>();
  for (const row of options) counts.set(row.underlying, (counts.get(row.underlying) || 0) + 1);
  return futures
    .filter((future) => priced.has(future.symbol) && (counts.get(future.symbol) || 0) > 0)
    .map((future) => future.symbol);
}

/** Every call and put on the selected futures. Filters only narrow the view. */
export function selectAllTerminalOptions(
  options: TerminalOptionRow[],
  underlyings: string[],
  filter?: OptionViewFilter,
) {
  const selected = new Set(underlyings);
  return options
    .filter((row) => selected.has(row.underlying) && (!filter || matchesOptionFilter(row, filter)))
    .sort((a, b) => a.underlying.localeCompare(b.underlying) || a.expiration.localeCompare(b.expiration) || a.strike - b.strike || a.right.localeCompare(b.right));
}

/**
 * One out-of-the-money contract per strike, inside the band around each selected future.
 * Strikes nearest the future are kept first, and the 120-contract cap is shared across futures.
 */
export function selectTerminalOptions(
  options: TerminalOptionRow[],
  underlyings: string[],
  forwardByUnderlying: Map<string, number>,
  bandPct: number,
  maxContracts = MAX_OPTION_CONTRACTS,
  filter?: OptionViewFilter,
) {
  const ranked: TerminalOptionRow[][] = [];
  for (const underlying of underlyings) {
    const forward = forwardByUnderlying.get(underlying);
    if (!(forward && forward > 0)) continue;
    const band = strikeBand(forward, bandPct);
    const byStrike = new Map<string, TerminalOptionRow>();
    for (const row of options) {
      if (row.underlying !== underlying || row.strike < band.low || row.strike > band.high) continue;
      if (filter && !matchesOptionFilter(row, { ...filter, underlying: "" })) continue;
      const key = `${row.expiration}|${row.strike}`;
      const preferPut = row.strike < forward;
      const current = byStrike.get(key);
      if (!current) {
        byStrike.set(key, row);
        continue;
      }
      if (preferPut && row.right === "P") byStrike.set(key, row);
      if (!preferPut && row.right === "C") byStrike.set(key, row);
    }
    ranked.push(
      [...byStrike.values()].sort(
        (a, b) => Math.abs(a.strike - forward) - Math.abs(b.strike - forward) || a.expiration.localeCompare(b.expiration) || a.strike - b.strike,
      ),
    );
  }

  const chosen: TerminalOptionRow[] = [];
  let index = 0;
  while (chosen.length < maxContracts) {
    let added = false;
    for (const rows of ranked) {
      const row = rows[index];
      if (!row) continue;
      chosen.push(row);
      added = true;
      if (chosen.length >= maxContracts) break;
    }
    if (!added) break;
    index += 1;
  }
  return chosen.sort((a, b) => a.underlying.localeCompare(b.underlying) || a.strike - b.strike || a.right.localeCompare(b.right));
}
