export type DatabentoStrategyProduct = {
  symbol: string;
  name: string;
  currency: string;
  category: "energy" | "metals" | "agriculture" | "livestock";
};

export const DATABENTO_STRATEGY_PRODUCTS: DatabentoStrategyProduct[] = [
  { symbol: "CL", name: "WTI Crude Oil", currency: "USD", category: "energy" },
  { symbol: "BRN", name: "Brent Crude", currency: "USD", category: "energy" },
  { symbol: "NG", name: "Natural Gas", currency: "USD", category: "energy" },
  { symbol: "HO", name: "NY Harbor ULSD", currency: "USD", category: "energy" },
  { symbol: "RB", name: "RBOB Gasoline", currency: "USD", category: "energy" },
  { symbol: "G", name: "Low Sulphur Gasoil", currency: "USD", category: "energy" },
  { symbol: "TFM", name: "Dutch TTF Gas", currency: "EUR", category: "energy" },
  { symbol: "GC", name: "Gold", currency: "USD", category: "metals" },
  { symbol: "SI", name: "Silver", currency: "USD", category: "metals" },
  { symbol: "HG", name: "Copper", currency: "USD", category: "metals" },
  { symbol: "PL", name: "Platinum", currency: "USD", category: "metals" },
  { symbol: "PA", name: "Palladium", currency: "USD", category: "metals" },
  { symbol: "ALI", name: "Aluminum", currency: "USD", category: "metals" },
  { symbol: "ZC", name: "Corn", currency: "USD", category: "agriculture" },
  { symbol: "ZW", name: "Chicago Wheat", currency: "USD", category: "agriculture" },
  { symbol: "KE", name: "KC Wheat", currency: "USD", category: "agriculture" },
  { symbol: "ZS", name: "Soybeans", currency: "USD", category: "agriculture" },
  { symbol: "ZL", name: "Soybean Oil", currency: "USD", category: "agriculture" },
  { symbol: "ZM", name: "Soybean Meal", currency: "USD", category: "agriculture" },
  { symbol: "ZO", name: "Oats", currency: "USD", category: "agriculture" },
  { symbol: "ZR", name: "Rough Rice", currency: "USD", category: "agriculture" },
  { symbol: "LE", name: "Live Cattle", currency: "USD", category: "livestock" },
  { symbol: "HE", name: "Lean Hogs", currency: "USD", category: "livestock" },
  { symbol: "GF", name: "Feeder Cattle", currency: "USD", category: "livestock" },
  { symbol: "CC", name: "Cocoa", currency: "USD", category: "agriculture" },
  { symbol: "KC", name: "Coffee C", currency: "USD", category: "agriculture" },
  { symbol: "CT", name: "Cotton No. 2", currency: "USD", category: "agriculture" },
  { symbol: "SB", name: "Sugar No. 11", currency: "USD", category: "agriculture" },
  { symbol: "OJ", name: "Orange Juice", currency: "USD", category: "agriculture" },
  { symbol: "C", name: "London Cocoa", currency: "GBP", category: "agriculture" },
  { symbol: "RC", name: "Robusta Coffee", currency: "USD", category: "agriculture" },
  { symbol: "W", name: "White Sugar", currency: "USD", category: "agriculture" },
];

const ALIASES: Record<string, string> = {
  WTI: "CL", "CL1!": "CL", CL1: "CL",
  BRENT: "BRN", "BRN1!": "BRN",
  NATGAS: "NG", "NG1!": "NG",
  HEATING: "HO", "HO1!": "HO",
  RBOB: "RB", "RB1!": "RB",
  GOLD: "GC", "GC1!": "GC",
  SILVER: "SI", "SI1!": "SI",
  COPPER: "HG", "HG1!": "HG",
  PLATINUM: "PL", "PL1!": "PL",
  PALLADIUM: "PA", "PA1!": "PA",
  ALUMINUM: "ALI", "ALI1!": "ALI",
  CORN: "ZC", "ZC1!": "ZC",
  WHEAT: "ZW", "ZW1!": "ZW",
  SOYBEAN: "ZS", "ZS1!": "ZS",
  COFFEE: "KC", "KC1!": "KC",
  SUGAR: "SB", "SB1!": "SB",
  COTTON: "CT", "CT1!": "CT",
  CATTLE: "LE", "LE1!": "LE",
  HOGS: "HE", "HE1!": "HE",
};

export function databentoProductForSymbol(symbol: string | undefined) {
  const key = String(symbol || "").trim().toUpperCase();
  const root = ALIASES[key] || key;
  return DATABENTO_STRATEGY_PRODUCTS.find((p) => p.symbol === root) || null;
}
