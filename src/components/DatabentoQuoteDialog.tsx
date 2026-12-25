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
import { toast } from "sonner";
import {
  fetchDatabentoMarket,
  formatBytes,
  formatUsd,
  quoteDatabentoMarket,
  type DatabentoQuote,
} from "@/services/databentoApi";
import type { CommodityMarketCategory } from "@/services/commodityMarketDbCache";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  categories?: CommodityMarketCategory[];
  onFetched?: () => void;
};

export function DatabentoQuoteDialog({ open, onOpenChange, categories, onFetched }: Props) {
  const [quote, setQuote] = useState<DatabentoQuote | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [quoting, setQuoting] = useState(false);
  const [fetching, setFetching] = useState(false);

  useEffect(() => {
    if (!open) {
      setQuote(null);
      setError(null);
      setQuoting(false);
      setFetching(false);
      return;
    }

    let cancelled = false;
    setQuoting(true);
    setError(null);
    setQuote(null);

    quoteDatabentoMarket(categories)
      .then((result) => {
        if (!cancelled) setQuote(result);
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Quote failed");
      })
      .finally(() => {
        if (!cancelled) setQuoting(false);
      });

    return () => {
      cancelled = true;
    };
  }, [open, JSON.stringify(categories ?? null)]);

  const confirmFetch = async () => {
    if (!quote) return;
    setFetching(true);
    setError(null);
    try {
      const result = await fetchDatabentoMarket(quote.costUsd, categories);
      const issues = [
        ...(result.skipped ?? []).map((s) => `${s.dataset}: ${s.error}`),
        ...(result.rejected ?? []),
      ];
      if (issues.length) {
        toast.warning("Some prices were kept on scraped data", { description: issues.join(" | ") });
      }
      onFetched?.();
      onOpenChange(false);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Databento download failed");
    } finally {
      setFetching(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Databento cost quote</DialogTitle>
          <DialogDescription>
            This estimate is free. Market data is downloaded only after you confirm.
          </DialogDescription>
        </DialogHeader>

        {quoting && <p className="text-sm text-muted-foreground">Estimating request cost…</p>}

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
                <span>Records</span>
                <span>{quote.recordCount.toLocaleString("en-US")}</span>
              </div>
              <div className="flex justify-between text-muted-foreground">
                <span>Schema</span>
                <span>{quote.schema}</span>
              </div>
              <div className="flex justify-between text-muted-foreground">
                <span>Window</span>
                <span>
                  {quote.start.slice(0, 10)} → {quote.end.slice(0, 16).replace("T", " ")} UTC
                </span>
              </div>
            </div>
            <ul className="space-y-1 text-xs text-muted-foreground">
              {quote.datasets.map((d) => (
                <li key={d.dataset}>
                  {d.dataset}: {d.symbols.length} symbols · {formatUsd(d.costUsd)} · {d.recordCount} records
                </li>
              ))}
            </ul>
            {!!quote.skipped?.length && (
              <Alert>
                <AlertDescription className="space-y-1 text-xs">
                  <p>Not available, kept on scraped data and not billed:</p>
                  {quote.skipped.map((s) => (
                    <p key={s.dataset}>{s.dataset}: {s.error}</p>
                  ))}
                </AlertDescription>
              </Alert>
            )}
            <p className="text-xs text-muted-foreground">
              Freight, bunker, LME metals and other unmapped contracts stay on the current scraped snapshot.
            </p>
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={fetching}>
            Cancel
          </Button>
          <Button onClick={confirmFetch} disabled={!quote || quoting || fetching}>
            {fetching ? "Downloading…" : `Confirm and download (${quote ? formatUsd(quote.costUsd) : "…"})`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
