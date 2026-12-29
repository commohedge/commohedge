import { useEffect, useMemo, useRef, useState } from "react";
import { Layout } from "@/components/Layout";
import { DatabentoVolSurface } from "@/components/DatabentoVolSurface";
import {
  FuturesBoard,
  MarketSnapshot,
  OptionChainBoard,
  OptionTape,
  RateBoard,
  formatBoardPrice,
} from "@/components/DatabentoMarketBoard";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DATABENTO_STRATEGY_PRODUCTS } from "@/services/databentoStrategyProducts";
import {
  fetchDatabentoTerminal,
  formatBytes,
  formatUsd,
  quoteDatabentoTerminal,
  quoteDatabentoTerminalAll,
  type DatabentoOutright,
  type DatabentoTerminalAllQuote,
  type DatabentoTerminalOption,
  type DatabentoTerminalPhase,
  type DatabentoTerminalPrice,
  type DatabentoTerminalQuote,
} from "@/services/databentoApi";
import { cacheHasMarketData, readTerminalCache, writeTerminalCache, type TerminalRateRow } from "@/services/databentoTerminalCache";
import { black76ImpliedVolPercent, rateOnDate, yearsToExpiration } from "@/services/databentoTerminalIv";
import {
  OPTION_PRICE_BATCH,
  matchesOptionFilter,
  normalizeOptionStrikes,
  selectAllTerminalOptions,
  symbolKey,
  underlyingsWithOptions,
  type OptionRightFilter,
  type OptionViewFilter,
} from "@/services/databentoTerminalOptions";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

type PriceRow = DatabentoTerminalPrice;
type RateRow = TerminalRateRow;

const DATASETS: Record<string, string> = {
  CL: "GLBX.MDP3", NG: "GLBX.MDP3", HO: "GLBX.MDP3", RB: "GLBX.MDP3",
  BRN: "IFEU.IMPACT", G: "IFEU.IMPACT", TFM: "NDEX.IMPACT",
  GC: "GLBX.MDP3", SI: "GLBX.MDP3", HG: "GLBX.MDP3", PL: "GLBX.MDP3", PA: "GLBX.MDP3", ALI: "GLBX.MDP3",
  ZC: "GLBX.MDP3", ZW: "GLBX.MDP3", KE: "GLBX.MDP3", ZS: "GLBX.MDP3", ZL: "GLBX.MDP3", ZM: "GLBX.MDP3",
  ZO: "GLBX.MDP3", ZR: "GLBX.MDP3", LE: "GLBX.MDP3", HE: "GLBX.MDP3", GF: "GLBX.MDP3",
  CC: "IFUS.IMPACT", KC: "IFUS.IMPACT", CT: "IFUS.IMPACT", SB: "IFUS.IMPACT", OJ: "IFUS.IMPACT",
  C: "IFEU.IMPACT", RC: "IFEU.IMPACT", W: "IFEU.IMPACT",
};

const STEPS: { phase: DatabentoTerminalPhase; title: string; detail: string }[] = [
  { phase: "futures-definitions", title: "1. Futures definitions", detail: "Every live outright future for the selected commodity." },
  { phase: "futures-prices", title: "2. Futures curve", detail: "Official settlement, or the last daily close when no settlement was published." },
  { phase: "rate-definitions", title: "3. Rate definitions", detail: "Every live money-market future for the commodity currency." },
  { phase: "rate-prices", title: "4. Rate curve", detail: "Rate = 100 − futures price, used by Black-76." },
  { phase: "option-definitions", title: "5. Option definitions", detail: "Monthly and weekly option chains. The underlying future comes from Databento." },
  { phase: "option-prices", title: "6. Option prices", detail: "Every call and put on the selected futures." },
];

const EMPTY_FILTER: OptionViewFilter = { underlying: "", expiration: "", right: "both", strikeMin: null, strikeMax: null };

function todayLocal() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function formatPrice(value: number) {
  return formatBoardPrice(value);
}

function allWithOptions(
  futures: DatabentoOutright[],
  prices: PriceRow[],
  options: DatabentoTerminalOption[],
) {
  return underlyingsWithOptions(futures, new Set(prices.map((row) => row.symbol)), options);
}

function chunkSymbols(symbols: string[]) {
  const batches: string[][] = [];
  for (let i = 0; i < symbols.length; i += OPTION_PRICE_BATCH) batches.push(symbols.slice(i, i + OPTION_PRICE_BATCH));
  return batches;
}

async function quoteOptionPrices(appSymbol: string, symbols: string[]) {
  const quotes = [];
  for (const batch of chunkSymbols(symbols)) {
    quotes.push(await quoteDatabentoTerminal("option-prices", { appSymbol, symbols: batch }));
  }
  const first = quotes[0];
  return {
    ...first,
    costUsd: quotes.reduce((sum, quote) => sum + quote.costUsd, 0),
    billableBytes: quotes.reduce((sum, quote) => sum + quote.billableBytes, 0),
    recordCount: quotes.reduce((sum, quote) => sum + quote.recordCount, 0),
    legs: quotes.flatMap((quote) => quote.legs),
    note: quotes.length > 1
      ? `${symbols.length} option contracts, quoted in ${quotes.length} batches of at most ${OPTION_PRICE_BATCH}.`
      : first?.note,
  };
}

async function downloadOptionPrices(
  appSymbol: string,
  symbols: string[],
  acceptedCostUsd: number,
  onBatch?: (prices: PriceRow[], done: number, total: number) => void,
) {
  const prices: PriceRow[] = [];
  let quoted = 0;
  const batches = chunkSymbols(symbols);
  for (let index = 0; index < batches.length; index++) {
    const batch = batches[index];
    const batchQuote = await quoteDatabentoTerminal("option-prices", { appSymbol, symbols: batch });
    quoted += batchQuote.costUsd;
    if (quoted > acceptedCostUsd + 1e-6) {
      throw new Error(`The cost is now $${quoted.toFixed(6)}, above the accepted quote. Already downloaded batches stay in the cache.`);
    }
    const result = await fetchDatabentoTerminal<{ prices: PriceRow[]; quotedCostUsd?: number }>("option-prices", { appSymbol, symbols: batch }, acceptedCostUsd);
    prices.push(...result.prices);
    onBatch?.(result.prices, index + 1, batches.length);
  }
  return { prices, costUsd: quoted };
}

function parseStrikeBound(value: string) {
  if (!value.trim()) return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

type TerminalSnap = {
  futures: DatabentoOutright[];
  futurePrices: PriceRow[];
  rateOutrights: DatabentoOutright[];
  rates: RateRow[];
  options: DatabentoTerminalOption[];
  optionPrices: PriceRow[];
  selectedUnderlyings: string[];
};

function pricedKeys(prices: PriceRow[]) {
  const keys = new Set<string>();
  for (const row of prices) {
    keys.add(row.symbol);
    keys.add(symbolKey(row.symbol));
  }
  return keys;
}

function mergeOptionPrices(existing: PriceRow[], incoming: PriceRow[]) {
  const map = new Map(existing.map((row) => [symbolKey(row.symbol), row]));
  for (const row of incoming) map.set(symbolKey(row.symbol), row);
  return [...map.values()];
}

/** ICE outrights keep the padded root and the switch character !. CME outrights have no spaces. */
function listedOutright(symbol: string) {
  if (!symbol || symbol.startsWith("UD:") || symbol.includes("-")) return false;
  if (!symbol.includes(" ")) return true;
  return /^.{4}F[A-Z0-9]{2}\d{4}!$/.test(symbol);
}

function definitionsReady(rows: { symbol: string }[]) {
  return rows.length > 0 && rows.every((row) => listedOutright(row.symbol));
}

export default function DatabentoTerminal() {
  const [symbol, setSymbol] = useState("GC");
  const [futures, setFutures] = useState<DatabentoOutright[]>([]);
  const [futurePrices, setFuturePrices] = useState<PriceRow[]>([]);
  const [rateOutrights, setRateOutrights] = useState<DatabentoOutright[]>([]);
  const [rates, setRates] = useState<RateRow[]>([]);
  const [options, setOptions] = useState<DatabentoTerminalOption[]>([]);
  const [optionPrices, setOptionPrices] = useState<PriceRow[]>([]);
  const [selectedUnderlyings, setSelectedUnderlyings] = useState<string[]>([]);
  const [bandPct, setBandPct] = useState(15);
  const [quote, setQuote] = useState<DatabentoTerminalQuote | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [curveReady, setCurveReady] = useState(false);
  const [surfaceRight, setSurfaceRight] = useState<"C" | "P">("C");
  const [runAllQuote, setRunAllQuote] = useState<DatabentoTerminalAllQuote | null>(null);
  const curveRef = useRef<HTMLDivElement>(null);
  const runAllQuoteRef = useRef<HTMLDivElement>(null);
  const runAllNoteRef = useRef<HTMLDivElement>(null);
  const [downloadNote, setDownloadNote] = useState<string | null>(null);
  const [cacheNote, setCacheNote] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [filter, setFilter] = useState<OptionViewFilter>(EMPTY_FILTER);
  const [strikeMinText, setStrikeMinText] = useState("");
  const [strikeMaxText, setStrikeMaxText] = useState("");

  const product = DATABENTO_STRATEGY_PRODUCTS.find((item) => item.symbol === symbol);
  const priceBySymbol = useMemo(() => new Map(futurePrices.map((row) => [row.symbol, row])), [futurePrices]);
  const optionBySymbol = useMemo(() => {
    const map = new Map<string, DatabentoTerminalOption>();
    for (const row of options) {
      map.set(row.symbol, row);
      map.set(symbolKey(row.symbol), row);
    }
    return map;
  }, [options]);
  const forwardByUnderlying = useMemo(() => new Map(futurePrices.map((row) => [row.symbol, row.price])), [futurePrices]);
  const optionCountByUnderlying = useMemo(() => {
    const counts = new Map<string, number>();
    for (const row of options) counts.set(row.underlying, (counts.get(row.underlying) || 0) + 1);
    return counts;
  }, [options]);

  const applyCache = (cachedSymbol: string) => {
    setHydrated(false);
    setQuote(null);
    setError(null);
    setCurveReady(false);
    setRunAllQuote(null);
    setFilter(EMPTY_FILTER);
    setStrikeMinText("");
    setStrikeMaxText("");
    setFutures([]);
    setFuturePrices([]);
    setRateOutrights([]);
    setRates([]);
    setOptions([]);
    setOptionPrices([]);
    setSelectedUnderlyings([]);
    void readTerminalCache(cachedSymbol).then((cache) => {
      if (!cacheHasMarketData(cache) || !cache) {
        setFutures([]);
        setFuturePrices([]);
        setRateOutrights([]);
        setRates([]);
        setOptions([]);
        setOptionPrices([]);
        setSelectedUnderlyings([]);
        setBandPct(15);
        setDownloadNote(null);
        setCacheNote(null);
        setHydrated(true);
        return;
      }
      setFutures(cache.futures);
      setFuturePrices(cache.futurePrices);
      setRateOutrights(cache.rateOutrights);
      setRates(cache.rates);
      setOptions(cache.options);
      setOptionPrices(cache.optionPrices);
      setSelectedUnderlyings(cache.selectedUnderlyings);
      setBandPct(cache.bandPct || 15);
      setDownloadNote(null);
      setCacheNote(`Restored from cache saved ${new Date(cache.savedAt).toLocaleString()}. No Databento request was sent.`);
      setCurveReady(cache.rates.length > 0 && cache.optionPrices.length > 0);
      setHydrated(true);
    });
  };

  useEffect(() => {
    applyCache(symbol);
  }, [symbol]);

  useEffect(() => {
    if (!hydrated) return;
    if (!futures.length && !futurePrices.length && !rateOutrights.length && !rates.length && !options.length && !optionPrices.length) return;
    void writeTerminalCache({
      symbol,
      savedAt: new Date().toISOString(),
      futures,
      futurePrices,
      rateOutrights,
      rates,
      options,
      optionPrices,
      selectedUnderlyings,
      bandPct,
    });
  }, [hydrated, symbol, futures, futurePrices, rateOutrights, rates, options, optionPrices, selectedUnderlyings, bandPct]);

  const resetFrom = (next: string) => {
    setSymbol(next);
  };

  const selectedOptions = useMemo(
    () => selectAllTerminalOptions(options, selectedUnderlyings),
    [options, selectedUnderlyings],
  );

  const bandRows = useMemo(() => selectedUnderlyings.flatMap((underlying) => {
    const forward = forwardByUnderlying.get(underlying);
    if (!(forward && forward > 0)) return [];
    const chain = options.filter((row) => row.underlying === underlying);
    return [{
      underlying,
      forward,
      chain: chain.length,
      selected: chain.length,
      strikeMin: chain.length ? Math.min(...chain.map((row) => row.strike)) : null,
      strikeMax: chain.length ? Math.max(...chain.map((row) => row.strike)) : null,
    }];
  }), [selectedUnderlyings, forwardByUnderlying, options]);

  const chainSummary = useMemo(() => futures.flatMap((future) => {
    const chain = options.filter((row) => row.underlying === future.symbol);
    if (!chain.length) return [];
    return [{
      underlying: future.symbol,
      expiration: future.expiration,
      count: chain.length,
      strikeMin: Math.min(...chain.map((row) => row.strike)),
      strikeMax: Math.max(...chain.map((row) => row.strike)),
      expirations: [...new Set(chain.map((row) => row.expiration))].sort(),
    }];
  }), [futures, options]);

  const pricedRows = useMemo(() => optionPrices.flatMap((market) => {
    const option = optionBySymbol.get(market.symbol) || optionBySymbol.get(symbolKey(market.symbol));
    if (!option) return [];
    return [{ ...option, ...market }];
  }), [optionPrices, optionBySymbol]);

  const missingOptionSymbols = useMemo(() => {
    const have = pricedKeys(optionPrices);
    return selectedOptions.filter((row) => !have.has(row.symbol) && !have.has(symbolKey(row.symbol)));
  }, [optionPrices, selectedOptions]);
  const visibleSelected = selectedOptions.filter((row) => matchesOptionFilter(row, filter));
  const visiblePriced = pricedRows.filter((row) => matchesOptionFilter(row, filter));
  const filterExpirations = useMemo(
    () => [...new Set([...options.map((row) => row.expiration), ...pricedRows.map((row) => row.expiration)])].sort(),
    [options, pricedRows],
  );
  const filterUnderlyings = useMemo(
    () => [...new Set([...selectedUnderlyings, ...pricedRows.map((row) => row.underlying)])],
    [selectedUnderlyings, pricedRows],
  );

  const payloadFor = (phase: DatabentoTerminalPhase) => {
    if (phase === "futures-prices" || phase === "option-definitions") return { appSymbol: symbol, futures };
    if (phase === "rate-prices") return { appSymbol: symbol, rateOutrights };
    if (phase === "option-prices") return { appSymbol: symbol, symbols: missingOptionSymbols.map((row) => row.symbol) };
    return { appSymbol: symbol };
  };

  const requestQuote = async (phase: DatabentoTerminalPhase) => {
    setBusy(true);
    setError(null);
    setQuote(null);
    setRunAllQuote(null);
    try {
      if (phase === "option-prices" && !missingOptionSymbols.length) {
        setDownloadNote("Every selected option close is already in the local cache. No Databento request was sent.");
        return;
      }
      if (phase === "option-prices") {
        setQuote(await quoteOptionPrices(symbol, missingOptionSymbols.map((row) => row.symbol)));
      } else {
        setQuote(await quoteDatabentoTerminal(phase, payloadFor(phase)));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Quote failed");
    } finally {
      setBusy(false);
    }
  };

  const confirmDownload = async () => {
    if (!quote) return;
    setBusy(true);
    setError(null);
    try {
      const phase = quote.phase;
      if (phase === "futures-definitions") {
        const result = await fetchDatabentoTerminal<{ futures: DatabentoOutright[] }>(phase, payloadFor(phase), quote.costUsd);
        setFutures(result.futures);
        setFuturePrices([]);
        setOptions([]);
        setOptionPrices([]);
        setSelectedUnderlyings([]);
        setCurveReady(false);
        setDownloadNote(`${result.futures.length} live futures downloaded and saved to cache.`);
      } else if (phase === "futures-prices") {
        const result = await fetchDatabentoTerminal<{ prices: PriceRow[] }>(phase, payloadFor(phase), quote.costUsd);
        setFuturePrices(result.prices);
        setSelectedUnderlyings(options.length ? allWithOptions(futures, result.prices, options) : result.prices.map((row) => row.symbol));
        setDownloadNote(`${result.prices.length} futures prices downloaded and saved to cache.`);
      } else if (phase === "rate-definitions") {
        const result = await fetchDatabentoTerminal<{ rateOutrights: DatabentoOutright[] }>(phase, payloadFor(phase), quote.costUsd);
        setRateOutrights(result.rateOutrights);
        setRates([]);
        setCurveReady(false);
        setDownloadNote(`${result.rateOutrights.length} rate futures downloaded and saved to cache.`);
      } else if (phase === "rate-prices") {
        const result = await fetchDatabentoTerminal<{ contracts: RateRow[] }>(phase, payloadFor(phase), quote.costUsd);
        setRates(result.contracts);
        setDownloadNote(`${result.contracts.length} rate closes downloaded and saved to cache.`);
        if (optionPrices.length) setCurveReady(true);
      } else if (phase === "option-definitions") {
        const result = await fetchDatabentoTerminal<{ options: DatabentoTerminalOption[] }>(phase, payloadFor(phase), quote.costUsd);
        const normalized = normalizeOptionStrikes(result.options, forwardByUnderlying);
        setOptions(normalized);
        setOptionPrices([]);
        setSelectedUnderlyings(allWithOptions(futures, futurePrices, normalized));
        setCurveReady(false);
        const usable = underlyingsWithOptions(futures, new Set(futurePrices.map((row) => row.symbol)), normalized);
        setDownloadNote(`${normalized.length} live options downloaded on ${usable.length} futures and saved to cache.`);
      } else {
        const downloaded = await downloadOptionPrices(symbol, missingOptionSymbols.map((row) => row.symbol), quote.costUsd, (batchPrices, done, total) => {
          setOptionPrices((prev) => mergeOptionPrices(prev, batchPrices));
          setDownloadNote(`Option prices ${done}/${total} batches saved to cache.`);
        });
        const prices = downloaded.prices;
        setDownloadNote(`${prices.length} option prices downloaded and saved to cache.`);
        if (rates.length) setCurveReady(true);
      }
      setCacheNote(null);
      setQuote(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Download failed");
    } finally {
      setBusy(false);
    }
  };

  const startRunAll = async () => {
    setBusy(true);
    setError(null);
    setRunAllQuote(null);
    try {
      const missingOptions = options.length
        ? options.filter((row) => !pricedKeys(optionPrices).has(row.symbol) && !pricedKeys(optionPrices).has(symbolKey(row.symbol))).map((row) => row.symbol)
        : [];
      const quote = await quoteDatabentoTerminalAll({
        appSymbol: symbol,
        futures,
        futurePricesLoaded: futurePrices.length > 0,
        rateOutrights,
        ratesLoaded: rates.length > 0,
        optionsLoaded: options.length > 0,
        optionSymbols: missingOptions,
      });
      if (!quote.items.length) {
        setDownloadNote("Every step is already loaded from cache. No Databento request was sent.");
        if (rates.length && optionPrices.length) {
          setCurveReady(true);
          requestAnimationFrame(() => curveRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
        } else {
          requestAnimationFrame(() => runAllNoteRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
        }
        return;
      }
      setQuote(null);
      setRunAllQuote(quote);
      requestAnimationFrame(() => runAllQuoteRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Run all quote failed");
    } finally {
      setBusy(false);
    }
  };

  const confirmRunAll = async () => {
    if (!runAllQuote) return;
    setBusy(true);
    setError(null);
    const snap: TerminalSnap = { futures, futurePrices, rateOutrights, rates, options, optionPrices, selectedUnderlyings };
    let remaining = runAllQuote.costUsd;
    const spend = (cost: number | undefined) => {
      if (cost == null || !Number.isFinite(cost)) throw new Error("The download did not return its cost. Already downloaded steps stay in the cache.");
      if (cost > remaining + 1e-6) {
        throw new Error(`The next step costs $${cost.toFixed(6)}, above the remaining confirmed amount. Already downloaded steps stay in the cache.`);
      }
      remaining -= cost;
    };
    try {
      if (!definitionsReady(snap.futures)) {
        const result = await fetchDatabentoTerminal<{ futures: DatabentoOutright[]; quotedCostUsd?: number }>("futures-definitions", { appSymbol: symbol }, remaining);
        spend(result.quotedCostUsd);
        snap.futures = result.futures;
        snap.futurePrices = [];
        snap.options = [];
        snap.optionPrices = [];
        snap.selectedUnderlyings = [];
        setFutures(result.futures);
        setFuturePrices([]);
        setOptions([]);
        setOptionPrices([]);
        setSelectedUnderlyings([]);
        setCurveReady(false);
      }
      if (!snap.futurePrices.length) {
        const result = await fetchDatabentoTerminal<{ prices: PriceRow[]; quotedCostUsd?: number }>("futures-prices", { appSymbol: symbol, futures: snap.futures }, remaining);
        spend(result.quotedCostUsd);
        snap.futurePrices = result.prices;
        setFuturePrices(result.prices);
      }
      if (!definitionsReady(snap.rateOutrights)) {
        const result = await fetchDatabentoTerminal<{ rateOutrights: DatabentoOutright[]; quotedCostUsd?: number }>("rate-definitions", { appSymbol: symbol }, remaining);
        spend(result.quotedCostUsd);
        snap.rateOutrights = result.rateOutrights;
        snap.rates = [];
        setRateOutrights(result.rateOutrights);
        setRates([]);
        setCurveReady(false);
      }
      if (!snap.rates.length) {
        const result = await fetchDatabentoTerminal<{ contracts: RateRow[]; quotedCostUsd?: number }>("rate-prices", { appSymbol: symbol, rateOutrights: snap.rateOutrights }, remaining);
        spend(result.quotedCostUsd);
        snap.rates = result.contracts;
        setRates(result.contracts);
      }
      if (!snap.options.length) {
        const result = await fetchDatabentoTerminal<{ options: DatabentoTerminalOption[]; quotedCostUsd?: number }>("option-definitions", { appSymbol: symbol, futures: snap.futures }, remaining);
        spend(result.quotedCostUsd);
        const forwards = new Map(snap.futurePrices.map((row) => [row.symbol, row.price]));
        snap.options = normalizeOptionStrikes(result.options, forwards);
        snap.optionPrices = [];
        setOptions(snap.options);
        setOptionPrices([]);
        setCurveReady(false);
      }
      snap.selectedUnderlyings = allWithOptions(snap.futures, snap.futurePrices, snap.options);
      setSelectedUnderlyings(snap.selectedUnderlyings);
      const have = pricedKeys(snap.optionPrices);
      const missing = selectAllTerminalOptions(snap.options, snap.selectedUnderlyings)
        .filter((row) => !have.has(row.symbol) && !have.has(symbolKey(row.symbol)))
        .map((row) => row.symbol);
      if (missing.length) {
        const downloaded = await downloadOptionPrices(symbol, missing, remaining, (batchPrices, done, total) => {
          snap.optionPrices = mergeOptionPrices(snap.optionPrices, batchPrices);
          setOptionPrices(snap.optionPrices);
          setDownloadNote(`Option prices ${done}/${total} batches saved to cache.`);
        });
        spend(downloaded.costUsd);
      }
      setCacheNote(null);
      setDownloadNote("Run all downloaded every remaining step and saved them to cache.");
      setRunAllQuote(null);
      if (snap.rates.length && snap.optionPrices.length) {
        setCurveReady(true);
        requestAnimationFrame(() => curveRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Run all download failed");
    } finally {
      setBusy(false);
    }
  };

  const valuationDate = todayLocal();
  const ivRows = useMemo(() => {
    if (!curveReady || !rates.length) return [];
    return pricedRows.flatMap((option) => {
      const forward = priceBySymbol.get(option.underlying)?.price;
      const ratePct = rateOnDate(rates, option.expiration);
      if (!(forward && forward > 0) || ratePct == null) return [];
      const years = yearsToExpiration(option.expiration, valuationDate);
      const iv = black76ImpliedVolPercent(option.right, forward, option.strike, ratePct / 100, years, option.price);
      return [{ ...option, forward, ratePct, years, iv }];
    });
  }, [curveReady, pricedRows, priceBySymbol, rates, valuationDate]);

  const visibleIv = ivRows.filter((row) => matchesOptionFilter(row, filter));
  const smileUnderlying = filter.underlying || visibleIv.find((row) => row.iv != null)?.underlying || selectedUnderlyings[0];
  const smileRows = visibleIv.filter((row) => row.iv != null && row.underlying === smileUnderlying);
  const smile = [...new Set(smileRows.map((row) => row.strike))].sort((a, b) => a - b).map((strike) => ({
    strike,
    call: smileRows.find((row) => row.strike === strike && row.right === "C")?.iv ?? null,
    put: smileRows.find((row) => row.strike === strike && row.right === "P")?.iv ?? null,
  }));
  const surfacePoints = ivRows
    .filter((row) => row.iv != null && row.right === surfaceRight)
    .filter((row) => matchesOptionFilter(row, { ...filter, expiration: "", right: surfaceRight, underlying: filter.underlying }))
    .map((row) => ({ strike: row.strike, forward: row.forward, expiration: row.expiration, iv: row.iv as number, right: row.right }));
  const term = [...new Set(visibleIv.map((row) => row.underlying))].flatMap((underlying) => {
    const forward = priceBySymbol.get(underlying)?.price;
    const rows = visibleIv.filter((row) => row.underlying === underlying && row.iv != null);
    if (!(forward && rows.length)) return [];
    const atm = rows.reduce((best, row) => Math.abs(row.strike - forward) < Math.abs(best.strike - forward) ? row : best);
    return [{ underlying, expiration: atm.expiration, strike: atm.strike, iv: atm.iv as number }];
  });

  const futuresReady = definitionsReady(futures);
  const ratesReady = definitionsReady(rateOutrights);
  const canQuote = (phase: DatabentoTerminalPhase) => {
    if (phase === "futures-prices") return futuresReady;
    if (phase === "rate-prices") return ratesReady;
    if (phase === "option-definitions") return futurePrices.length > 0 && futuresReady;
    if (phase === "option-prices") return missingOptionSymbols.length > 0;
    return true;
  };

  const stepStatus = (phase: DatabentoTerminalPhase) => {
    if (phase === "futures-definitions") return futures.length ? `${futures.length} futures` : "";
    if (phase === "futures-prices") return futurePrices.length ? `${futurePrices.length} closes` : "";
    if (phase === "rate-definitions") return rateOutrights.length ? `${rateOutrights.length} contracts` : "";
    if (phase === "rate-prices") return rates.length ? `${rates.length} closes` : "";
    if (phase === "option-definitions") return options.length ? `${options.length} options` : "";
    if (phase === "option-prices") {
      if (missingOptionSymbols.length) return optionPrices.length ? `${optionPrices.length} closes, ${missingOptionSymbols.length} still to quote` : `${missingOptionSymbols.length} selected`;
      return optionPrices.length ? `${optionPrices.length} closes` : "";
    }
    return "";
  };

  const ivBlockReason = !optionPrices.length
    ? ""
    : !rates.length
      ? rateOutrights.length
        ? "Rate definitions are loaded. Download the rate curve closes before computing implied volatility."
        : "Load the rate definitions and the rate curve before computing implied volatility."
      : !pricedRows.length
        ? "The downloaded option closes do not match the loaded option definitions."
        : "";

  const updateFilter = (patch: Partial<OptionViewFilter>) => {
    setFilter((prev) => ({ ...prev, ...patch }));
  };

  const filterBar = (optionsLoaded: boolean) => optionsLoaded ? (
    <div className="flex flex-wrap items-end gap-3">
      <div className="space-y-1">
        <Label>Underlying</Label>
        <Select value={filter.underlying || "all"} onValueChange={(value) => updateFilter({ underlying: value === "all" ? "" : value })}>
          <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All futures</SelectItem>
            {filterUnderlyings.map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-1">
        <Label>Option maturity</Label>
        <Select value={filter.expiration || "all"} onValueChange={(value) => updateFilter({ expiration: value === "all" ? "" : value })}>
          <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All maturities</SelectItem>
            {filterExpirations.map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-1">
        <Label>Right</Label>
        <Select value={filter.right} onValueChange={(value) => updateFilter({ right: value as OptionRightFilter })}>
          <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="both">Calls and puts</SelectItem>
            <SelectItem value="C">Calls</SelectItem>
            <SelectItem value="P">Puts</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-1">
        <Label>Strike min</Label>
        <Input className="w-28" value={strikeMinText} onChange={(e) => { setStrikeMinText(e.target.value); updateFilter({ strikeMin: parseStrikeBound(e.target.value) }); }} />
      </div>
      <div className="space-y-1">
        <Label>Strike max</Label>
        <Input className="w-28" value={strikeMaxText} onChange={(e) => { setStrikeMaxText(e.target.value); updateFilter({ strikeMax: parseStrikeBound(e.target.value) }); }} />
      </div>
      <Button variant="outline" onClick={() => { setFilter(EMPTY_FILTER); setStrikeMinText(""); setStrikeMaxText(""); }}>Clear filters</Button>
    </div>
  ) : null;

  return (
    <Layout title="Databento Terminal">
      <div className="space-y-6 p-4 md:p-6">
        <div>
          <h1 className="text-2xl font-semibold">Databento Terminal</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Full futures curve, option chain, Black-76 implied volatility, then the vol curve. Each download is quoted first. Nothing is billed until you confirm the displayed cost. Confirmed downloads are saved in the local cache and reused on the next visit. Reload the definitions if a cache still holds a shorter curve from before this change.
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Commodity</CardTitle>
            <CardDescription>Monthly option roots, plus the weekly roots listed for that commodity on Databento. ICE option parents already include the weekly and yearly terms of that root.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap items-end gap-3">
            <div className="space-y-1">
              <Label>Instrument</Label>
              <Select value={symbol} onValueChange={resetFrom}>
                <SelectTrigger className="w-72"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {DATABENTO_STRATEGY_PRODUCTS.map((item) => (
                    <SelectItem key={item.symbol} value={item.symbol}>{item.symbol} · {item.name} · {item.currency}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <p className="text-sm text-muted-foreground">{product ? `${product.name}, ${product.currency}` : ""}</p>
          </CardContent>
        </Card>

        {futures.length > 0 && (
          <MarketSnapshot
            product={product ? `${product.symbol} · ${product.name}` : symbol}
            currency={product?.currency || ""}
            dataset={DATASETS[symbol] || "Databento"}
            futures={futures}
            prices={futurePrices}
            rates={rates}
            options={options}
            optionPrices={optionPrices}
          />
        )}

        {(cacheNote || downloadNote) && !quote && (
          <div ref={runAllNoteRef}>
          <Card>
            <CardHeader>
              <CardTitle>{cacheNote ? "Cache" : "Download"}</CardTitle>
              <CardDescription>Cached rows are reused locally. A new Databento download still asks for the cost first.</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm">{cacheNote || downloadNote}</p>
            </CardContent>
          </Card>
          </div>
        )}

        <Card>
          <CardHeader>
            <CardTitle>Run all</CardTitle>
            <CardDescription>
              Quotes every remaining step in one estimate, including the futures curve, the rate curve, the option chain, and the option prices. Cached steps are skipped. Nothing is billed until you confirm that total.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button disabled={busy || !hydrated} onClick={() => void startRunAll()}>
              Run all{runAllQuote ? ` · ${formatUsd(runAllQuote.costUsd)}` : ""}
            </Button>
          </CardContent>
        </Card>

        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {STEPS.map((step) => (
            <Card key={step.phase}>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">{step.title}</CardTitle>
                <CardDescription>{step.detail}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2">
                <Button variant="outline" disabled={busy || !hydrated || !canQuote(step.phase)} onClick={() => requestQuote(step.phase)}>
                  Estimate cost
                </Button>
                {stepStatus(step.phase) && <p className="text-xs text-muted-foreground">{stepStatus(step.phase)}</p>}
                {step.phase === "option-prices" && options.length > 0 && (
                  <p className="text-xs text-muted-foreground">
                    {missingOptionSymbols.length
                      ? `${missingOptionSymbols.length} calls and puts still missing from cache on the selected futures.`
                      : selectedOptions.length
                        ? "Selected option prices are already cached."
                        : "Select a future that still has live options."}
                  </p>
                )}
              </CardContent>
            </Card>
          ))}
        </div>

        {runAllQuote && (
          <div ref={runAllQuoteRef}>
          <Card>
            <CardHeader>
              <CardTitle>Run all cost quote</CardTitle>
              <CardDescription>This is the estimate for every remaining step. It is free. Credits are used only after Confirm and download.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex flex-wrap gap-6 text-sm">
                <span>Cost <strong>{formatUsd(runAllQuote.costUsd)}</strong></span>
                <span>Size {formatBytes(runAllQuote.billableBytes)}</span>
                <span>Records {runAllQuote.recordCount}</span>
              </div>
              <ul className="text-xs text-muted-foreground space-y-1">
                {runAllQuote.items.map((item) => (
                  <li key={item.phase}>{item.phase}: {formatUsd(item.costUsd)} · {item.recordCount} records. {item.note}</li>
                ))}
              </ul>
              <p className="text-xs text-muted-foreground">Confirming downloads every listed step. The run stops before a step that would exceed this total.</p>
              <div className="flex gap-2">
                <Button onClick={() => void confirmRunAll()} disabled={busy}>Confirm and download ({formatUsd(runAllQuote.costUsd)})</Button>
                <Button variant="outline" onClick={() => setRunAllQuote(null)} disabled={busy}>Cancel</Button>
              </div>
            </CardContent>
          </Card>
          </div>
        )}

        {(quote || error) && (
          <Card>
            <CardHeader>
              <CardTitle>Cost quote</CardTitle>
              <CardDescription>The estimate is free. Credits are used only after Confirm and download.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {error && <p className="text-sm text-destructive">{error}</p>}
              {quote && (
                <>
                  <div className="flex flex-wrap gap-6 text-sm">
                    <span>Cost <strong>{formatUsd(quote.costUsd)}</strong></span>
                    <span>Size {formatBytes(quote.billableBytes)}</span>
                    <span>Records {quote.recordCount}</span>
                  </div>
                  {quote.phase === "option-prices" && (
                    <div className="space-y-1 text-sm">
                      {bandRows.map((row) => (
                        <p key={row.underlying}>
                          {row.underlying}: future {formatPrice(row.forward)}, strikes ±{row.pct}% from {formatPrice(row.low)} to {formatPrice(row.high)}, {row.selected} contracts.
                        </p>
                      ))}
                    </div>
                  )}
                  <ul className="text-xs text-muted-foreground space-y-1">
                    {quote.legs.map((leg) => (
                      <li key={leg.name}>
                        {leg.name}: {quote.phase === "option-prices" ? `${leg.symbols.length} symbols` : `${leg.symbols.slice(0, 8).join(", ")}${leg.symbols.length > 8 ? "…" : ""}`} · {formatUsd(leg.costUsd)}
                      </li>
                    ))}
                  </ul>
                  {quote.note && <p className="text-xs text-muted-foreground">{quote.note}</p>}
                  <div className="flex gap-2">
                    <Button onClick={confirmDownload} disabled={busy}>Confirm and download ({formatUsd(quote.costUsd)})</Button>
                    <Button variant="outline" onClick={() => setQuote(null)} disabled={busy}>Cancel</Button>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        )}

        {futures.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Futures curve</CardTitle>
              <CardDescription>
                {!futuresReady
                  ? "These ICE contracts are not listed outrights. Estimate the futures definitions again, then the curve."
                  : futurePrices.length
                    ? "Official settlement when Databento published one, otherwise the last daily close. Every future with options is selected after the download."
                    : "Definitions downloaded. Estimate the futures curve to load the closes."}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {futurePrices.length > 0 && (
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={[...futures].sort((a, b) => a.expiration.localeCompare(b.expiration)).flatMap((future) => {
                      const price = priceBySymbol.get(future.symbol);
                      return price ? [{ symbol: future.symbol, expiration: future.expiration, price: price.price }] : [];
                    })}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="expiration" />
                      <YAxis domain={["auto", "auto"]} />
                      <Tooltip />
                      <Line type="monotone" dataKey="price" stroke="#2563eb" dot />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}
              {futurePrices.length > 0 && options.length > 0 && (
                <Button
                  variant="outline"
                  onClick={() => setSelectedUnderlyings(allWithOptions(futures, futurePrices, options))}
                >
                  Select every future with options
                </Button>
              )}
              <FuturesBoard
                futures={futures}
                prices={futurePrices}
                optionCountByUnderlying={optionCountByUnderlying}
                optionsLoaded={options.length > 0}
                selected={selectedUnderlyings}
                onToggle={(futureSymbol, checked) => {
                  setSelectedUnderlyings((prev) => checked ? prev.filter((item) => item !== futureSymbol) : [...prev, futureSymbol]);
                }}
              />
            </CardContent>
          </Card>
        )}

        {rateOutrights.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Rate curve</CardTitle>
              <CardDescription>
                {!ratesReady
                  ? "These ICE rate contracts are not listed outrights. Estimate the rate definitions again, then the curve."
                  : rates.length
                    ? "Black-76 uses the rate interpolated at each option expiration."
                    : "Rate definitions downloaded. Estimate the rate curve to load the closes."}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <RateBoard rows={rates.length ? rates : rateOutrights.map((row) => ({ symbol: row.symbol, expiration: row.expiration, price: NaN, rate: NaN, asOf: "" }))} />
            </CardContent>
          </Card>
        )}

        {options.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Option selection</CardTitle>
              <CardDescription>
                {options.length} live options on the loaded futures. The next price request keeps every call and put on the selected futures, at every listed strike.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm">{selectedOptions.length} contracts selected for the next price quote.</p>
              {filterBar(true)}

              {bandRows.length === 0 && (
                <p className="text-sm text-muted-foreground">Select a future that has live options. The front future can have none, because those options may already have expired or exercise into a later future.</p>
              )}

              {bandRows.map((row) => (
                <div key={row.underlying} className="rounded-md border p-3 text-sm space-y-1">
                  <p className="font-medium">{row.underlying} · future {formatPrice(row.forward)}</p>
                  <p className="text-muted-foreground">
                    {row.chain} options on this future
                    {row.strikeMin != null && row.strikeMax != null ? `, listed strikes ${formatPrice(row.strikeMin)} to ${formatPrice(row.strikeMax)}` : ""}.
                  </p>
                </div>
              ))}

              {chainSummary.length > 0 && (
                <p className="text-sm text-muted-foreground">
                  {chainSummary.length} futures carry listed options. The chain below groups calls and puts on the same strike.
                </p>
              )}

              {visibleSelected.length > 0 && (
                <>
                  <OptionChainBoard rows={visibleSelected} forwardByUnderlying={forwardByUnderlying} rightFilter={filter.right} />
                  <OptionTape rows={visibleSelected} mode="selection" />
                </>
              )}
            </CardContent>
          </Card>
        )}

        {optionPrices.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Option prices</CardTitle>
              <CardDescription>
                {visiblePriced.length} of {optionPrices.length} downloaded prices match the current filters. Calls and puts are read on the same strike. Venue IV appears only when the dataset publishes statistic 14.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {filterBar(true)}
              <OptionChainBoard
                rows={visiblePriced.map((row) => {
                  const solved = ivRows.find((item) => item.symbol === row.symbol);
                  return solved ? { ...row, iv: solved.iv, ratePct: solved.ratePct, forward: solved.forward } : row;
                })}
                forwardByUnderlying={forwardByUnderlying}
                rightFilter={filter.right}
              />
              <OptionTape rows={visiblePriced} mode="prices" />
            </CardContent>
          </Card>
        )}

        {optionPrices.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Implied volatility</CardTitle>
              <CardDescription>Computed locally with Black-76 from the Databento option price, the underlying future, and the rate curve. This step has no Databento cost.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <Button
                onClick={() => {
                  setCurveReady(true);
                  requestAnimationFrame(() => curveRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
                }}
                disabled={!rates.length || !pricedRows.length}
              >
                Generate vol curve
              </Button>
              {ivBlockReason && <p className="text-sm text-muted-foreground">{ivBlockReason}</p>}
              {curveReady && (
                <p className="text-sm text-muted-foreground">
                  {ivRows.filter((row) => row.iv != null).length} implied volatilities solved from {pricedRows.length} option prices.
                </p>
              )}
            </CardContent>
          </Card>
        )}

        {curveReady && (
          <div ref={curveRef} className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Vol smile {smileUnderlying || ""}</CardTitle>
                <CardDescription>Calls and puts are drawn separately. A maturity filter limits this smile; the 3D curve keeps every solved maturity.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {filterBar(true)}
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={smile}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="strike" />
                      <YAxis domain={["auto", "auto"]} unit="%" />
                      <Tooltip />
                      <Line type="monotone" dataKey="call" name="Call" stroke="#7c3aed" dot connectNulls />
                      <Line type="monotone" dataKey="put" name="Put" stroke="#0f766e" dot connectNulls />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Vol surface 3D</CardTitle>
                <CardDescription>Moneyness, days to expiration, and Black-76 implied volatility. One maturity is drawn as a 3D curve; several maturities become a surface.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex gap-2">
                  <Button variant={surfaceRight === "C" ? "default" : "outline"} onClick={() => setSurfaceRight("C")}>Calls</Button>
                  <Button variant={surfaceRight === "P" ? "default" : "outline"} onClick={() => setSurfaceRight("P")}>Puts</Button>
                </div>
                <DatabentoVolSurface
                  points={surfacePoints}
                  valuationDate={valuationDate}
                  title={`${surfaceRight === "C" ? "Call" : "Put"} IV surface`}
                />
              </CardContent>
            </Card>

            {term.length > 1 && (
              <Card>
                <CardHeader>
                  <CardTitle>ATM vol curve</CardTitle>
                  <CardDescription>Strike nearest the future, one point per selected underlying.</CardDescription>
                </CardHeader>
                <CardContent className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={term}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="underlying" />
                      <YAxis domain={["auto", "auto"]} unit="%" />
                      <Tooltip />
                      <Line type="monotone" dataKey="iv" stroke="#0f766e" dot />
                    </LineChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            )}

            <Card>
              <CardHeader>
                <CardTitle>Option IV</CardTitle>
                <CardDescription>{visibleIv.length} {visibleIv.length === 1 ? "row" : "rows"} after filters. Black-76 IV is solved locally from the Databento price, the future, and the rate.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <OptionChainBoard rows={visibleIv} forwardByUnderlying={forwardByUnderlying} rightFilter={filter.right} />
                <OptionTape rows={visibleIv} mode="iv" />
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </Layout>
  );
}
