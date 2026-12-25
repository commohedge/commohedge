import { useCallback, useState } from "react";
import { DatabentoQuoteDialog } from "@/components/DatabentoQuoteDialog";
import { isDatabentoSource } from "@/services/marketDataSource";
import type { CommodityMarketCategory } from "@/services/commodityMarketDbCache";

const DATABENTO_CATEGORIES: CommodityMarketCategory[] = ["energy", "metals", "agricultural"];

export function useDatabentoQuoteGate() {
  const [open, setOpen] = useState(false);
  const [categories, setCategories] = useState<CommodityMarketCategory[] | undefined>();
  const [afterFetch, setAfterFetch] = useState<(() => void) | undefined>();

  const requestIfDatabento = useCallback((
    cats?: CommodityMarketCategory[],
    onFetched?: () => void,
  ) => {
    if (!isDatabentoSource()) return false;
    const wanted = (cats?.length ? cats : DATABENTO_CATEGORIES).filter((c) =>
      DATABENTO_CATEGORIES.includes(c),
    );
    if (!wanted.length) return false;
    setCategories(wanted);
    setAfterFetch(() => onFetched);
    setOpen(true);
    return true;
  }, []);

  const dialog = (
    <DatabentoQuoteDialog
      open={open}
      onOpenChange={setOpen}
      categories={categories}
      onFetched={() => afterFetch?.()}
    />
  );

  return { requestIfDatabento, dialog, open };
}
