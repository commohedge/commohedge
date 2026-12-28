import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  fetchDatabentoStrategyDefinitions,
  fetchDatabentoStrategyPrices,
  formatBytes,
  formatUsd,
  quoteDatabentoStrategy,
  type DatabentoOutright,
  type DatabentoStrategyPrices,
  type DatabentoStrategyQuote,
  type DatabentoStrategyRequest,
} from "@/services/databentoApi";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  request: DatabentoStrategyRequest | null;
  onLoaded: (result: DatabentoStrategyPrices) => void;
};

export function DatabentoStrategyDialog({ open, onOpenChange, request, onLoaded }: Props) {
  const [quote, setQuote] = useState<DatabentoStrategyQuote | null>(null);
  const [definitions, setDefinitions] = useState<{ futures: DatabentoOutright[]; rateOutrights: DatabentoOutright[] } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open || !request) {
      setQuote(null);
      setDefinitions(null);
      setError(null);
      setBusy(false);
      return;
    }
    let cancelled = false;
    setBusy(true);
    setError(null);
    setQuote(null);
    setDefinitions(null);
    quoteDatabentoStrategy("definitions", request)
      .then((result) => {
        if (!cancelled) setQuote(result);
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Quote failed");
      })
      .finally(() => {
        if (!cancelled) setBusy(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, request?.appSymbol, request?.currency, request?.hedgeStart, request?.monthsToHedge]);

  const confirm = async () => {
    if (!quote || !request) return;
    setBusy(true);
    setError(null);
    try {
      if (quote.phase === "definitions") {
        const downloaded = await fetchDatabentoStrategyDefinitions(request, quote.costUsd);
        const defs = { futures: downloaded.futures, rateOutrights: downloaded.rateOutrights };
        setDefinitions(defs);
        const next = await quoteDatabentoStrategy("prices", request, defs);
        setQuote(next);
        return;
      }
      if (!definitions) throw new Error("Contract list is missing. Estimate the cost again.");
      const prices = await fetchDatabentoStrategyPrices(request, definitions, quote.costUsd);
      onLoaded(prices);
      onOpenChange(false);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Databento download failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Databento cost quote</DialogTitle>
          <DialogDescription>
            {quote?.phase === "prices"
              ? "Step 2 of 2: prices for the contracts of this maturity only."
              : "Step 1 of 2: contract list for this commodity and its currency rate. The estimate is free."}
          </DialogDescription>
        </DialogHeader>

        {busy && !quote && <p className="text-sm text-muted-foreground">Estimating request cost…</p>}

        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {quote && (
          <div className="space-y-3 text-sm">
            <div className="rounded-lg border bg-muted/30 p-4 space-y-1">
              <div className="flex justify-between">
                <span>Estimated cost</span>
                <span className="font-semibold">{formatUsd(quote.costUsd)}</span>
              </div>
              <div className="flex justify-between text-muted-foreground">
                <span>Billable size</span>
                <span>{formatBytes(quote.billableBytes)}</span>
              </div>
              <div className="flex justify-between text-muted-foreground">
                <span>Maturity</span>
                <span>{quote.maturitySymbol ? `${quote.maturitySymbol} · ` : ""}{quote.maturityDate}</span>
              </div>
            </div>
            <ul className="space-y-1 text-xs text-muted-foreground">
              {quote.legs.map((leg) => (
                <li key={leg.name}>
                  {leg.name}: {leg.symbols.join(", ")} · {formatUsd(leg.costUsd)}
                </li>
              ))}
            </ul>
            {quote.note && <p className="text-xs text-muted-foreground">{quote.note}</p>}
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={busy}>
            Cancel
          </Button>
          <Button onClick={confirm} disabled={!quote || busy}>
            {busy ? "Working…" : `Confirm and download (${quote ? formatUsd(quote.costUsd) : "…"})`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
