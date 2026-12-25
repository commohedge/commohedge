import { useEffect, useState } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { getMarketDataSource } from "@/services/marketDataSource";
import { hasAnyDatabentoSnapshot, readDatabentoMarketFromDb } from "@/services/databentoMarketDbCache";

export function MarketDataSourceBanner() {
  const [source, setSource] = useState(getMarketDataSource());
  const [hasSnapshot, setHasSnapshot] = useState(hasAnyDatabentoSnapshot());

  useEffect(() => {
    const refresh = () => {
      setSource(getMarketDataSource());
      setHasSnapshot(hasAnyDatabentoSnapshot());
      void readDatabentoMarketFromDb("energy").then((hit) => {
        if (hit?.data?.length) setHasSnapshot(true);
      });
    };
    refresh();
    window.addEventListener("settingsUpdated", refresh);
    window.addEventListener("databentoSnapshotUpdated", refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener("settingsUpdated", refresh);
      window.removeEventListener("databentoSnapshotUpdated", refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);

  if (source !== "databento") return null;

  return (
    <Alert className="mb-4">
      <AlertDescription>
        {hasSnapshot
          ? "Market data source: Databento. Refresh asks for a free cost quote before any paid download. Unmapped contracts stay on scraped data."
          : "Databento is selected, but no confirmed snapshot exists yet. Screens still show scraped data until you request Databento and confirm the cost."}
      </AlertDescription>
    </Alert>
  );
}
