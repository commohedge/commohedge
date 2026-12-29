import type { ReactNode } from "react";
import type { DatabentoOutright, DatabentoTerminalOption, DatabentoTerminalPrice } from "@/services/databentoApi";
import "@/styles/databento-terminal.css";

export type BoardPrice = DatabentoTerminalPrice;
export type BoardRate = DatabentoTerminalPrice & { expiration: string; rate: number };

export function formatBoardPrice(value: number | undefined) {
  if (value == null || !Number.isFinite(value)) return "—";
  const digits = Math.abs(value) >= 100 ? 2 : Math.abs(value) >= 10 ? 3 : 4;
  return value.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: digits });
}

export function formatBoardQty(value: number | undefined) {
  if (value == null || !Number.isFinite(value)) return "—";
  return Math.round(value).toLocaleString("en-US");
}

function hasNumber(rows: Array<Record<string, unknown>>, key: string) {
  return rows.some((row) => typeof row[key] === "number" && Number.isFinite(row[key] as number));
}

function sourceLabel(row: BoardPrice | undefined) {
  if (!row) return "—";
  if (row.source === "settlement") {
    const quality = row.settlementFinal == null ? "" : row.settlementFinal ? " final" : " preliminary";
    const actual = row.settlementActual ? ", actual" : "";
    return `Settlement${quality}${actual}`;
  }
  return "Daily close";
}

function DeskTable({
  id,
  label,
  children,
}: {
  id: string;
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="db-table-wrap" tabIndex={0} role="region" aria-labelledby={id}>
      <table className="db-table">
        <caption id={id}>{label}</caption>
        {children}
      </table>
    </div>
  );
}

export function MarketSnapshot({
  product,
  currency,
  dataset,
  futures,
  prices,
  rates,
  options,
  optionPrices,
}: {
  product: string;
  currency: string;
  dataset: string;
  futures: DatabentoOutright[];
  prices: BoardPrice[];
  rates: BoardRate[];
  options: DatabentoTerminalOption[];
  optionPrices: BoardPrice[];
}) {
  const ordered = [...futures].sort((a, b) => a.expiration.localeCompare(b.expiration));
  const front = ordered[0];
  const frontPrice = prices.find((row) => row.symbol === front?.symbol);
  const settlements = prices.filter((row) => row.source === "settlement").length;
  const asOf = prices.map((row) => row.asOf).filter(Boolean).sort().at(-1) || "—";
  const specs = futures.find((row) => row.tick != null || row.contractSize != null || row.exchange);
  return (
    <div className="space-y-2">
      <div className="db-desk">
        <div className="db-desk-metric"><span>Product</span><strong>{product}</strong></div>
        <div className="db-desk-metric"><span>Dataset</span><strong>{dataset}</strong></div>
        <div className="db-desk-metric"><span>Front future</span><strong>{front?.symbol || "—"}</strong></div>
        <div className="db-desk-metric"><span>Front price</span><strong>{formatBoardPrice(frontPrice?.price)}</strong></div>
        <div className="db-desk-metric"><span>As of</span><strong>{asOf}</strong></div>
        <div className="db-desk-metric"><span>Settlements</span><strong>{prices.length ? `${settlements}/${prices.length}` : "—"}</strong></div>
        <div className="db-desk-metric"><span>Rate contracts</span><strong>{rates.length || "—"}</strong></div>
        <div className="db-desk-metric"><span>Options priced</span><strong>{optionPrices.length ? `${optionPrices.length}/${options.length || optionPrices.length}` : options.length || "—"}</strong></div>
      </div>
      <p className="db-legend">
        <span>Prices in {currency}.</span>
        <span>Settlement is the official venue price. Daily close is the last Databento ohlcv-1d trade, on a UTC day.</span>
        {specs?.exchange && <span>Exchange {specs.exchange}.</span>}
        {specs?.tick != null && <span>Tick {formatBoardPrice(specs.tick)}.</span>}
        {specs?.contractSize != null && <span>Contract size {formatBoardQty(specs.contractSize)} {specs.unit || ""}.</span>}
        {prices.length > 0 && !hasNumber(prices as Array<Record<string, unknown>>, "openInterest") && (
          <span>This cache stores the settlement or close only. Open interest, volume, and session range appear after the next confirmed download.</span>
        )}
      </p>
    </div>
  );
}

export function FuturesBoard({
  futures,
  prices,
  optionCountByUnderlying,
  optionsLoaded,
  selected,
  onToggle,
}: {
  futures: DatabentoOutright[];
  prices: BoardPrice[];
  optionCountByUnderlying: Map<string, number>;
  optionsLoaded: boolean;
  selected: string[];
  onToggle: (symbol: string, checked: boolean) => void;
}) {
  const ordered = [...futures].sort((a, b) => a.expiration.localeCompare(b.expiration) || a.symbol.localeCompare(b.symbol));
  const bySymbol = new Map(prices.map((row) => [row.symbol, row]));
  const front = ordered.find((row) => bySymbol.has(row.symbol));
  const frontPrice = front ? bySymbol.get(front.symbol)?.price : undefined;
  const show = {
    change: hasNumber(prices as Array<Record<string, unknown>>, "netChange"),
    range: prices.some((row) => row.open != null || row.high != null || row.low != null),
    close: hasNumber(prices as Array<Record<string, unknown>>, "close") || hasNumber(prices as Array<Record<string, unknown>>, "officialClose"),
    volume: hasNumber(prices as Array<Record<string, unknown>>, "clearedVolume") || hasNumber(prices as Array<Record<string, unknown>>, "volume"),
    oi: hasNumber(prices as Array<Record<string, unknown>>, "openInterest"),
    specs: futures.some((row) => row.tick != null || row.contractSize != null),
  };

  return (
    <DeskTable id="futures-curve-table" label="Futures curve">
      <thead>
        <tr>
          <th>Use</th>
          <th>Contract</th>
          <th>Expiry</th>
          <th className="num">Price</th>
          <th>Source</th>
          <th className="num">Vs front</th>
          {show.change && <th className="num">Change</th>}
          {show.range && <th className="num">Open</th>}
          {show.range && <th className="num">High</th>}
          {show.range && <th className="num">Low</th>}
          {show.close && <th className="num">Session close</th>}
          {show.volume && <th className="num">Volume</th>}
          {show.oi && <th className="num">Open interest</th>}
          {show.specs && <th className="num">Tick</th>}
          {show.specs && <th className="num">Size</th>}
          <th>As of</th>
          <th className="num">Options</th>
        </tr>
      </thead>
      <tbody>
        {ordered.map((future) => {
          const price = bySymbol.get(future.symbol);
          const checked = selected.includes(future.symbol);
          const optionCount = optionCountByUnderlying.get(future.symbol) || 0;
          const spread = price && frontPrice != null ? price.price - frontPrice : undefined;
          const sessionClose = price?.officialClose ?? price?.close;
          const volume = price?.clearedVolume ?? price?.volume;
          return (
            <tr key={future.symbol} className={future.symbol === front?.symbol ? "db-front" : undefined}>
              <td>
                <input
                  type="checkbox"
                  aria-label={`Use ${future.symbol} for the option chain`}
                  checked={checked}
                  disabled={!price || (optionsLoaded && optionCount === 0)}
                  onChange={() => onToggle(future.symbol, checked)}
                />
              </td>
              <th scope="row">{future.symbol}</th>
              <td>{future.expiration}</td>
              <td className="num">{formatBoardPrice(price?.price)}</td>
              <td>{sourceLabel(price)}</td>
              <td className={`num ${spread == null || spread === 0 ? "" : spread > 0 ? "db-pos" : "db-neg"}`}>
                {spread == null ? "—" : `${spread > 0 ? "+" : ""}${formatBoardPrice(spread)}`}
              </td>
              {show.change && (
                <td className={`num ${price?.netChange == null ? "" : price.netChange > 0 ? "db-pos" : price.netChange < 0 ? "db-neg" : ""}`}>
                  {price?.netChange == null ? "—" : `${price.netChange > 0 ? "+" : ""}${formatBoardPrice(price.netChange)}`}
                </td>
              )}
              {show.range && <td className="num">{formatBoardPrice(price?.open)}</td>}
              {show.range && <td className="num">{formatBoardPrice(price?.high)}</td>}
              {show.range && <td className="num">{formatBoardPrice(price?.low)}</td>}
              {show.close && <td className="num">{formatBoardPrice(sessionClose)}</td>}
              {show.volume && <td className="num">{formatBoardQty(volume)}</td>}
              {show.oi && <td className="num">{formatBoardQty(price?.openInterest)}</td>}
              {show.specs && <td className="num">{formatBoardPrice(future.tick)}</td>}
              {show.specs && <td className="num">{future.contractSize != null ? `${formatBoardQty(future.contractSize)} ${future.unit || ""}`.trim() : "—"}</td>}
              <td>{price?.asOf || "—"}</td>
              <td className="num">{optionsLoaded ? optionCount : "—"}</td>
            </tr>
          );
        })}
      </tbody>
    </DeskTable>
  );
}

export function RateBoard({ rows }: { rows: BoardRate[] }) {
  const ordered = [...rows].sort((a, b) => a.expiration.localeCompare(b.expiration));
  return (
    <DeskTable id="rate-curve-table" label="Rate curve">
      <thead>
        <tr>
          <th>Contract</th>
          <th>Expiry</th>
          <th className="num">Price</th>
          <th className="num">Rate</th>
          <th>Source</th>
          <th>As of</th>
        </tr>
      </thead>
      <tbody>
        {ordered.map((row) => (
          <tr key={row.symbol}>
            <th scope="row">{row.symbol}</th>
            <td>{row.expiration}</td>
            <td className="num">{Number.isFinite(row.price) ? formatBoardPrice(row.price) : "—"}</td>
            <td className="num">{Number.isFinite(row.rate) ? `${row.rate.toFixed(3)}%` : "—"}</td>
            <td>{Number.isFinite(row.price) ? sourceLabel(row) : "—"}</td>
            <td>{row.asOf || "—"}</td>
          </tr>
        ))}
      </tbody>
    </DeskTable>
  );
}

type ChainLeg = DatabentoTerminalOption & Partial<BoardPrice> & { iv?: number | null; ratePct?: number; forward?: number };

export function OptionChainBoard({
  rows,
  forwardByUnderlying,
  rightFilter,
}: {
  rows: ChainLeg[];
  forwardByUnderlying: Map<string, number>;
  rightFilter: "both" | "C" | "P";
}) {
  const groups = new Map<string, ChainLeg[]>();
  for (const row of rows) {
    const key = `${row.underlying}|${row.expiration}`;
    const list = groups.get(key) || [];
    list.push(row);
    groups.set(key, list);
  }
  const keys = [...groups.keys()].sort();
  const hiddenGroups = Math.max(0, keys.length - 8);
  const shownKeys = keys.slice(0, 8);
  const showCalls = rightFilter !== "P";
  const showPuts = rightFilter !== "C";
  const priced = rows.some((row) => row.price != null);
  const showIv = rows.some((row) => row.venueIv != null || row.iv != null);
  const showDelta = rows.some((row) => row.venueDelta != null);
  const showOi = rows.some((row) => row.openInterest != null);

  if (!keys.length) return null;

  return (
    <div className="space-y-4">
      {hiddenGroups > 0 && (
        <p className="text-sm text-muted-foreground">
          Showing the first 8 chains. {hiddenGroups} more match the filters. Choose an underlying and a maturity to read one chain.
        </p>
      )}
      {shownKeys.map((key) => {
        const [underlying, expiration] = key.split("|");
        const legs = groups.get(key) || [];
        const forward = forwardByUnderlying.get(underlying);
        const strikes = [...new Set(legs.map((row) => row.strike))].sort((a, b) => a - b);
        const atm = forward != null
          ? strikes.reduce((best, strike) => Math.abs(strike - forward) < Math.abs(best - forward) ? strike : best, strikes[0])
          : null;
        return (
          <div key={key} className="space-y-2">
            <div className="db-chain-head">
              <strong>{underlying} · options expire {expiration}</strong>
              <span>Future {formatBoardPrice(forward)} · {strikes.length} strikes{atm != null ? ` · ATM ${formatBoardPrice(atm)}` : ""}</span>
            </div>
            <DeskTable id={`chain-${underlying}-${expiration}`} label={`Option chain ${underlying} ${expiration}`}>
              <thead>
                <tr>
                  {showCalls && priced && <th className="num db-call">Call</th>}
                  {showCalls && showIv && <th className="num db-call">Call IV</th>}
                  {showCalls && showDelta && <th className="num db-call">Call delta</th>}
                  {showCalls && showOi && <th className="num db-call">Call OI</th>}
                  <th className="num">Strike</th>
                  <th className="num">Vs future</th>
                  {showPuts && priced && <th className="num db-put">Put</th>}
                  {showPuts && showIv && <th className="num db-put">Put IV</th>}
                  {showPuts && showDelta && <th className="num db-put">Put delta</th>}
                  {showPuts && showOi && <th className="num db-put">Put OI</th>}
                </tr>
              </thead>
              <tbody>
                {strikes.map((strike) => {
                  const call = legs.find((row) => row.strike === strike && row.right === "C");
                  const put = legs.find((row) => row.strike === strike && row.right === "P");
                  const moneyness = forward && forward > 0 ? ((strike / forward) - 1) * 100 : null;
                  const callIv = call?.iv != null ? `${call.iv.toFixed(2)}%` : call?.venueIv != null ? formatBoardPrice(call.venueIv) : "—";
                  const putIv = put?.iv != null ? `${put.iv.toFixed(2)}%` : put?.venueIv != null ? formatBoardPrice(put.venueIv) : "—";
                  return (
                    <tr key={strike} className={strike === atm ? "db-atm" : undefined}>
                      {showCalls && priced && <td className="num">{formatBoardPrice(call?.price)}</td>}
                      {showCalls && showIv && <td className="num">{callIv}</td>}
                      {showCalls && showDelta && <td className="num">{call?.venueDelta == null ? "—" : call.venueDelta.toFixed(3)}</td>}
                      {showCalls && showOi && <td className="num">{formatBoardQty(call?.openInterest)}</td>}
                      <th scope="row" className="num">{formatBoardPrice(strike)}</th>
                      <td className="num">{moneyness == null ? "—" : `${moneyness >= 0 ? "+" : ""}${moneyness.toFixed(1)}%`}</td>
                      {showPuts && priced && <td className="num">{formatBoardPrice(put?.price)}</td>}
                      {showPuts && showIv && <td className="num">{putIv}</td>}
                      {showPuts && showDelta && <td className="num">{put?.venueDelta == null ? "—" : put.venueDelta.toFixed(3)}</td>}
                      {showPuts && showOi && <td className="num">{formatBoardQty(put?.openInterest)}</td>}
                    </tr>
                  );
                })}
              </tbody>
            </DeskTable>
          </div>
        );
      })}
    </div>
  );
}

export function OptionTape({
  rows,
  mode,
}: {
  rows: ChainLeg[];
  mode: "selection" | "prices" | "iv";
}) {
  const ordered = [...rows].sort((a, b) =>
    a.underlying.localeCompare(b.underlying)
    || a.expiration.localeCompare(b.expiration)
    || a.strike - b.strike
    || a.right.localeCompare(b.right),
  );
  return (
    <DeskTable id={`option-tape-${mode}`} label="Option contracts">
      <thead>
        <tr>
          <th>Contract</th>
          <th>Underlying</th>
          <th>Expiry</th>
          <th className="num">Strike</th>
          <th>Right</th>
          {mode !== "selection" && <th className="num">Price</th>}
          {mode !== "selection" && <th>Source</th>}
          {mode === "prices" && <th className="num">Venue IV</th>}
          {mode === "iv" && <th className="num">Future</th>}
          {mode === "iv" && <th className="num">Rate</th>}
          {mode === "iv" && <th className="num">Black-76 IV</th>}
          {mode !== "selection" && <th>As of</th>}
        </tr>
      </thead>
      <tbody>
        {ordered.map((row) => (
          <tr key={row.symbol}>
            <th scope="row">{row.symbol}</th>
            <td>{row.underlying}</td>
            <td>{row.expiration}</td>
            <td className="num">{formatBoardPrice(row.strike)}</td>
            <td>{row.right === "C" ? "Call" : "Put"}</td>
            {mode !== "selection" && <td className="num">{formatBoardPrice(row.price)}</td>}
            {mode !== "selection" && <td>{sourceLabel(row.price != null ? row as BoardPrice : undefined)}</td>}
            {mode === "prices" && <td className="num">{row.venueIv == null ? "—" : formatBoardPrice(row.venueIv)}</td>}
            {mode === "iv" && <td className="num">{formatBoardPrice(row.forward)}</td>}
            {mode === "iv" && <td className="num">{row.ratePct == null ? "—" : `${row.ratePct.toFixed(3)}%`}</td>}
            {mode === "iv" && <td className="num">{row.iv == null ? "—" : `${row.iv.toFixed(2)}%`}</td>}
            {mode !== "selection" && <td>{row.asOf || "—"}</td>}
          </tr>
        ))}
      </tbody>
    </DeskTable>
  );
}
