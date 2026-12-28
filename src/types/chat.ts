export interface Message {
  role: "user" | "assistant";
  content: string;
}

export type ResponseStyle = "concise" | "detailed" | "technical";

export type DisplayMode = "card" | "json";

export type ChatProvider = "gemini" | "grok";

export interface ChatSettings {
  responseStyle: ResponseStyle;
  enableMarketData: boolean;
  enableFunctionCalls: boolean;
  customInstructions: string;
  displayMode: DisplayMode;
  provider: ChatProvider;
}

export const DEFAULT_SETTINGS: ChatSettings = {
  responseStyle: "concise",
  enableMarketData: true,
  enableFunctionCalls: true,
  customInstructions: "",
  displayMode: "card",
  provider: "gemini",
};

/** Contexte commodities envoyé au chat. */
export interface AppCommodityContext {
  spotPrices?: Record<string, number>;
  volatilities?: Record<string, number>;
  lastUpdated?: string;
  exposuresSummary?: Array<{ commodity: string; quantity: number; type: string; value: number; maturity?: string }>;
}

export interface CommodityExtractionData {
  commodity: string | null;
  quantity: number | null;
  unit: string | null;
  exposure: "buy" | "sell" | null;
  maturity: string | number | null;
  currentPrice: number | null;
  barrier: number | null;
  hedgeDirection: "upside" | "downside" | null;
}

function isCommodityExtraction(value: unknown): value is CommodityExtractionData {
  if (!value || typeof value !== "object") return false;
  const data = value as Record<string, unknown>;
  return "commodity" in data && "quantity" in data && "exposure" in data && "maturity" in data;
}

export function parseCommodityExtractionFromResponse(content: string): { data: CommodityExtractionData | null; cleanContent: string } {
  try {
    const tagged = content.match(/COMMO_DATA:\s*(\{[\s\S]*?\})/);
    if (tagged) {
      const parsed = JSON.parse(tagged[1]);
      if (isCommodityExtraction(parsed)) {
        return {
          data: parsed,
          cleanContent: content.replace(/\n?COMMO_DATA:\s*\{[\s\S]*?\}/, "").trim(),
        };
      }
    }

    const jsonBlock = content.match(/```json\s*(\{[\s\S]*?\})\s*```/);
    if (jsonBlock) {
      const parsed = JSON.parse(jsonBlock[1]);
      if (isCommodityExtraction(parsed)) {
        return {
          data: parsed,
          cleanContent: content.replace(/```json\s*\{[\s\S]*?\}\s*```/, "").trim(),
        };
      }
    }

    return { data: null, cleanContent: content };
  } catch (error) {
    console.error("Failed to parse commodity extraction:", error);
    return { data: null, cleanContent: content };
  }
}
