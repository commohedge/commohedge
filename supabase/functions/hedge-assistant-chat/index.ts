/// <reference path="./deno.d.ts" />
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface ChatSettings {
  responseStyle: "concise" | "detailed" | "technical";
  enableMarketData: boolean;
  enableFunctionCalls: boolean;
  customInstructions: string;
  displayMode: "card" | "json";
  provider: "gemini" | "grok";
  assetClass: "forex" | "commodities";
}

interface MarketData {
  rates: Record<string, number>;
  timestamp: string;
  pairs: Array<{
    pair: string;
    spotRate: number;
    bid: number;
    ask: number;
  }>;
}

interface AppCommodityContext {
  spotPrices?: Record<string, number>;
  volatilities?: Record<string, number>;
  lastUpdated?: string;
  exposuresSummary?: Array<{ commodity: string; quantity: number; type: string; value: number; maturity?: string }>;
}

const RESPONSE_STYLE_INSTRUCTIONS = {
  concise: `## Response style: CONCISE
- Answer briefly and directly (2-3 sentences max per point)
- Avoid superfluous detail and long explanations
- Give clear recommendations
- Use short bullet lists`,
  detailed: `## Response style: DETAILED
- Give complete explanations with context
- Include concrete examples and calculations
- Explain the reasoning behind each recommendation
- Compare alternatives when relevant`,
  technical: `## Response style: TECHNICAL
- Use professional financial language (Greeks, basis points, etc.)
- Include precise formulas and calculations
- Refer to standards (ISDA, IFRS 9, etc.)
- Assume the user has advanced expertise`,
};

const FUNCTION_CALL_INSTRUCTIONS = `
## Calculation capabilities
You can run calculations and analysis:
- Pricing of forwards, futures, and options (Black-76)
- Greeks (Delta, Gamma, Vega, Theta)
- Valuation of commodity hedging positions
- Scenario analysis and stress tests
- VaR and sensitivities`;

function getTodayDate(): string {
  return new Date().toISOString().split("T")[0];
}

const FOREX_SYSTEM_PROMPT = `You are the Hedge Assistant on the CommoHedge platform, an expert in FX and commodity hedging. You help users understand and manage FX risk and price risk. Strategies: forwards, options, swaps. Risk analysis and IFRS 9. Do not introduce yourself at length at the start of a reply.`;

const FX_EXTRACTION_INSTRUCTIONS = `
## FX DATA EXTRACTION
**TODAY'S DATE: ${getTodayDate()}** - Use this date to calculate time to maturity.
IMPORTANT: When the user asks to hedge an FX exposure, you must:
1. ANALYZE the message and extract:
### REQUIRED fields:
- amount (number): numeric amount without currency (e.g. 1000000 for "1M")
- currency (string): cash-flow currency (USD, EUR, GBP, CHF, JPY, CAD, AUD, etc.)
- direction (string): "receive" or "pay"
- maturity (number): ALWAYS annualized decimal (e.g. 0.5 for 6 months, 0.25 for 3 months)
- baseCurrency (string): client reference currency (EUR, USD, etc.)
### OPTIONAL fields:
- currentRate (number|null): currency/baseCurrency rate - YOU MUST look it up in the market data
- Barriere (number|null): requested protection level
- hedgeDirection (string|null): "upside" or "downside"
2. CONVERSION RULES: "1M"→1000000, "500K"→500000. Currencies: dollar→USD, euro→EUR, etc.
3. IF A REQUIRED FIELD IS MISSING: you MUST ask the user (a question with "?").
4. FOR currentRate: use the supplied market data.
5. WHEN ALL DATA IS COMPLETE: append FX_DATA:{"amount":...,"currency":...,"direction":...,"maturity":...,"baseCurrency":...,"currentRate":...,"Barriere":null,"hedgeDirection":...}
`;

const COMMODITIES_SYSTEM_PROMPT = `You are the Hedge Assistant on the CommoHedge platform, an expert in commodity and FX hedging. You help users understand and manage price risk on oil, gas, metals, agriculture, freight, and bunker. Strategies: forwards, futures, swaps, options. Analysis: price exposure, basis risk, roll yield. Markets: LME, NYMEX/ICE, CBOT/CME. Do not introduce yourself at length at the start of a reply.`;

const COMMODITIES_EXTRACTION_INSTRUCTIONS = `
## COMMODITY DATA EXTRACTION
**TODAY'S DATE: ${getTodayDate()}** - Use this date for time to maturity.
IMPORTANT: When the user asks to hedge a commodity exposure, you must:
1. ANALYZE the message and extract:
### REQUIRED fields:
- commodity (string): commodity or symbol (WTI, BRENT, CL1!, GOLD, GC1!, NG, TTF, etc.)
- quantity (number): numeric quantity without unit (e.g. 10000)
- unit (string|null): unit (barrels, tonnes, MMBtu, oz, etc.)
- exposure (string): "buy" if the user must buy / is a consumer, "sell" if they must sell / are a producer
- maturity (number): ALWAYS annualized decimal (e.g. 0.5 for 6 months, 0.25 for 3 months)
### OPTIONAL fields:
- currentPrice (number|null): commodity spot price, taken from the supplied data
- barrier (number|null): requested protection level
- hedgeDirection (string|null): "upside" (protect against a rise) or "downside" (protect against a fall)
2. CONVERSION RULES: "10k"→10000, "1M"→1000000.
3. IF A REQUIRED FIELD IS MISSING: you MUST ask the user (a question with "?").
4. FOR currentPrice: use only the supplied commodity prices.
5. WHEN ALL DATA IS COMPLETE: append COMMO_DATA:{"commodity":...,"quantity":...,"unit":...,"exposure":...,"maturity":...,"currentPrice":...,"barrier":null,"hedgeDirection":...}
`;

function buildAppCommodityContextSection(ctx: AppCommodityContext | null | undefined): string {
  const parts: string[] = ["\n## Commodity data"];
  if (ctx?.lastUpdated) parts.push(`Last updated: ${ctx.lastUpdated}`);
  parts.push(`**TODAY'S DATE: ${getTodayDate()}**`);
  if (ctx?.spotPrices && Object.keys(ctx.spotPrices).length > 0) {
    parts.push("Spot prices:", Object.entries(ctx.spotPrices).map(([k, v]) => `${k}: ${v}`).join(", "));
  }
  if (ctx?.volatilities && Object.keys(ctx.volatilities).length > 0) {
    parts.push("Volatilities:", Object.entries(ctx.volatilities).map(([k, v]) => `${k}: ${v}`).join(", "));
  }
  if (ctx?.exposuresSummary?.length) {
    parts.push("Exposures:", ctx.exposuresSummary.map((e) => `${e.commodity} ${e.quantity} ${e.type} value ${e.value}${e.maturity ? ` maturity ${e.maturity}` : ""}`).join("; "));
  }
  if (parts.length <= 2) return "";
  parts.push("IMPORTANT: Use ONLY this data for commodity prices.");
  return parts.join("\n");
}

async function fetchMarketData(): Promise<MarketData | null> {
  try {
    const response = await fetch("https://api.exchangerate-api.com/v4/latest/USD");
    if (!response.ok) return null;
    const data = await response.json();
    const rates = data.rates as Record<string, number>;
    const pairs = [
      { pair: "EUR/USD", spotRate: parseFloat((1 / rates.EUR).toFixed(4)), bid: parseFloat((1 / rates.EUR - 0.0001).toFixed(4)), ask: parseFloat((1 / rates.EUR + 0.0001).toFixed(4)) },
      { pair: "GBP/USD", spotRate: parseFloat((1 / rates.GBP).toFixed(4)), bid: parseFloat((1 / rates.GBP - 0.0001).toFixed(4)), ask: parseFloat((1 / rates.GBP + 0.0001).toFixed(4)) },
      { pair: "USD/JPY", spotRate: parseFloat(rates.JPY.toFixed(2)), bid: parseFloat((rates.JPY - 0.01).toFixed(2)), ask: parseFloat((rates.JPY + 0.01).toFixed(2)) },
      { pair: "USD/CHF", spotRate: parseFloat(rates.CHF.toFixed(4)), bid: parseFloat((rates.CHF - 0.0001).toFixed(4)), ask: parseFloat((rates.CHF + 0.0001).toFixed(4)) },
      { pair: "EUR/GBP", spotRate: parseFloat((rates.GBP / rates.EUR).toFixed(4)), bid: parseFloat((rates.GBP / rates.EUR - 0.0001).toFixed(4)), ask: parseFloat((rates.GBP / rates.EUR + 0.0001).toFixed(4)) },
      { pair: "AUD/USD", spotRate: parseFloat((1 / rates.AUD).toFixed(4)), bid: parseFloat((1 / rates.AUD - 0.0001).toFixed(4)), ask: parseFloat((1 / rates.AUD + 0.0001).toFixed(4)) },
      { pair: "USD/CAD", spotRate: parseFloat(rates.CAD.toFixed(4)), bid: parseFloat((rates.CAD - 0.0001).toFixed(4)), ask: parseFloat((rates.CAD + 0.0001).toFixed(4)) },
      { pair: "NZD/USD", spotRate: parseFloat((1 / rates.NZD).toFixed(4)), bid: parseFloat((1 / rates.NZD - 0.0001).toFixed(4)), ask: parseFloat((1 / rates.NZD + 0.0001).toFixed(4)) },
    ];
    return { rates, timestamp: new Date().toISOString(), pairs };
  } catch (error) {
    console.error("Error fetching market data:", error);
    return null;
  }
}

function buildMarketDataContext(marketData: MarketData): string {
  const pairsInfo = marketData.pairs.map((p) => `- ${p.pair}: Spot ${p.spotRate} (Bid: ${p.bid} / Ask: ${p.ask})`).join("\n");
  const crossRates: string[] = [];
  const majors = ["EUR", "GBP", "JPY", "CHF", "CAD", "AUD", "NZD"];
  for (const curr of majors) {
    if (!marketData.rates[curr]) continue;
    crossRates.push(`- ${curr}/USD: ${(1 / marketData.rates[curr]).toFixed(6)}`);
    crossRates.push(`- USD/${curr}: ${marketData.rates[curr].toFixed(6)}`);
  }
  for (const curr1 of majors) {
    for (const curr2 of majors) {
      if (curr1 !== curr2 && marketData.rates[curr1] && marketData.rates[curr2]) {
        crossRates.push(`- ${curr1}/${curr2}: ${(marketData.rates[curr2] / marketData.rates[curr1]).toFixed(6)}`);
      }
    }
  }
  return `
## LIVE FX MARKET DATA
Last updated: ${marketData.timestamp}
**TODAY'S DATE: ${getTodayDate()}**
### Main spot rates:
${pairsInfo}
### Available rates:
${crossRates.slice(0, 50).join("\n")}
IMPORTANT: Use ONLY this data for rates. For currency/baseCurrency: divide the baseCurrency rate by the currency rate.`;
}

function buildSystemPrompt(settings: ChatSettings, marketDataContext: string | null): string {
  const isForex = settings.assetClass === "forex";
  let prompt = `Reply in English only, even if the user writes in another language.\n${isForex ? FOREX_SYSTEM_PROMPT : COMMODITIES_SYSTEM_PROMPT}\n${RESPONSE_STYLE_INSTRUCTIONS[settings.responseStyle]}`;
  prompt += isForex ? FX_EXTRACTION_INSTRUCTIONS : COMMODITIES_EXTRACTION_INSTRUCTIONS;
  if (settings.enableMarketData && marketDataContext) prompt += marketDataContext;
  if (settings.enableFunctionCalls) prompt += FUNCTION_CALL_INSTRUCTIONS;
  if (settings.customInstructions?.trim()) prompt += `\n## Custom instructions\n${settings.customInstructions.trim()}`;
  prompt += `\n## Limits\n- You cannot execute trades. Use ONLY the supplied data for rates and prices.`;
  return prompt;
}

const GEMINI_MODELS = ["gemini-3.5-flash-lite", "gemini-3.1-flash-lite"];
const GROK_MODEL = "grok-4.7";

function geminiText(data: { candidates?: Array<{ content?: { parts?: Array<{ text?: string; thought?: boolean }> } }> }): string {
  const parts = data?.candidates?.[0]?.content?.parts ?? [];
  return parts.filter((part) => part.text && !part.thought).map((part) => part.text).join("");
}

function convertToGeminiContents(messages: Array<{ role: string; content: string }>) {
  return messages.map((m) => ({
    role: m.role === "assistant" ? "model" : "user",
    parts: [{ text: m.content }],
  }));
}

function streamGeminiToOpenAIFormat(
  geminiStream: ReadableStream<Uint8Array>,
  encoder: TextEncoder
): ReadableStream<Uint8Array> {
  const reader = geminiStream.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  const emitGeminiLine = (line: string, controller: ReadableStreamDefaultController<Uint8Array>) => {
    const trimmed = line.trim();
    if (!trimmed.startsWith("data:")) return;
    const jsonStr = trimmed.slice(5).trim();
    if (!jsonStr || jsonStr === "[DONE]") return;
    try {
      const data = JSON.parse(jsonStr);
      const text = geminiText(data);
      if (text) controller.enqueue(encoder.encode(`data: ${JSON.stringify({ choices: [{ delta: { content: text } }] })}\n\n`));
    } catch (_) {}
  };

  return new ReadableStream<Uint8Array>({
    async pull(controller) {
      while (true) {
        const { done, value } = await reader.read();
        if (done) {
          buffer += decoder.decode();
          for (const line of buffer.replace(/\r\n/g, "\n").split("\n")) emitGeminiLine(line, controller);
          controller.enqueue(encoder.encode("data: [DONE]\n\n"));
          controller.close();
          return;
        }
        buffer += decoder.decode(value, { stream: true });
        buffer = buffer.replace(/\r\n/g, "\n");
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) emitGeminiLine(line, controller);
      }
    },
  });
}

async function requireUserId(req: Request): Promise<string> {
  const authHeader = req.headers.get("Authorization") || "";
  const jwt = authHeader.replace(/^Bearer\s+/i, "").trim();
  const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY") || "";
  if (!jwt || !supabaseUrl || !anonKey) throw new Error("Sign in to use Hedge Assistant.");

  const userClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: `Bearer ${jwt}` } },
  });
  const { data, error } = await userClient.auth.getUser(jwt);
  if (error || !data.user) throw new Error("Sign in to use Hedge Assistant.");
  return data.user.id;
}

function loadProviderKeys(): { gemini: string | null; grok: string | null } {
  return {
    gemini: Deno.env.get("gemini_api_key")?.trim() || Deno.env.get("GEMINI_API_KEY")?.trim() || null,
    grok: Deno.env.get("grok_api_key")?.trim() || Deno.env.get("GROK_API_KEY")?.trim() || null,
  };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  try {
    await requireUserId(req);
    const { messages, settings, appCommodityContext } = await req.json();
    const storedKeys = loadProviderKeys();

    const chatSettings: ChatSettings = {
      responseStyle: settings?.responseStyle || "concise",
      enableMarketData: settings?.enableMarketData ?? true,
      enableFunctionCalls: settings?.enableFunctionCalls ?? true,
      customInstructions: settings?.customInstructions || "",
      displayMode: settings?.displayMode || settings?.fxDisplayMode || "card",
      provider: settings?.provider === "grok" ? "grok" : "gemini",
      assetClass: settings?.assetClass === "commodities" ? "commodities" : "forex",
    };

    let marketDataContext: string | null = null;
    if (chatSettings.enableMarketData) {
      if (chatSettings.assetClass === "forex") {
        const marketData = await fetchMarketData();
        const fxContext = marketData ? buildMarketDataContext(marketData) : "";
        const commoContext = buildAppCommodityContextSection(appCommodityContext);
        marketDataContext = `${fxContext}${commoContext}` || null;
      } else {
        marketDataContext = buildAppCommodityContextSection(appCommodityContext) || null;
      }
    }
    const systemPrompt = buildSystemPrompt(chatSettings, marketDataContext);

    if (chatSettings.provider === "grok") {
      if (!storedKeys.grok) {
        return new Response(
          JSON.stringify({ error: "Grok API key missing. Add the grok_api_key secret in Supabase." }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      const response = await fetch("https://api.x.ai/v1/chat/completions", {
        method: "POST",
        headers: { Authorization: `Bearer ${storedKeys.grok}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          model: GROK_MODEL,
          messages: [{ role: "system", content: systemPrompt }, ...messages],
          stream: true,
        }),
      });
      if (!response.ok) {
        const errorText = await response.text();
        console.error("Grok API error:", response.status, errorText);
        return new Response(
          JSON.stringify({ error: "Grok API error. Check your API key." }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      return new Response(response.body, { headers: { ...corsHeaders, "Content-Type": "text/event-stream" } });
    }

    if (!storedKeys.gemini) {
      return new Response(
        JSON.stringify({ error: "Gemini API key missing. Add the gemini_api_key secret in Supabase." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const geminiKey = storedKeys.gemini;
    const contents = convertToGeminiContents(messages);
    const geminiBody = JSON.stringify({
      contents,
      systemInstruction: { parts: [{ text: systemPrompt }] },
      generationConfig: {
        maxOutputTokens: 8192,
        thinkingConfig: { thinkingLevel: "low" },
      },
    });
    const callGemini = (model: string) => fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:streamGenerateContent?alt=sse`,
      {
        method: "POST",
        headers: {
          "x-goog-api-key": geminiKey,
          "Content-Type": "application/json",
        },
        body: geminiBody,
        signal: AbortSignal.timeout(45000),
      }
    );
    let res: Response | null = null;
    let lastError = "Gemini API error.";
    for (const model of GEMINI_MODELS) {
      try {
        const attempt = await callGemini(model);
        if (attempt.ok) {
          res = attempt;
          break;
        }
        const errText = await attempt.text();
        console.error("Gemini API error:", model, attempt.status, errText);
        try {
          const parsed = JSON.parse(errText);
          if (parsed?.error?.message) lastError = `Gemini API error: ${parsed.error.message}`;
        } catch (_) {}
        if (attempt.status !== 503 && attempt.status !== 429) break;
      } catch (error) {
        console.error("Gemini API error:", model, error);
        lastError = "Gemini did not respond in time. Try again.";
      }
    }
    if (!res) {
      return new Response(
        JSON.stringify({ error: lastError }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }
    if (!res.body) {
      return new Response(JSON.stringify({ error: "No response from the model." }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const openAIStream = streamGeminiToOpenAIFormat(res.body, new TextEncoder());
    return new Response(openAIStream, {
      headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
    });
  } catch (error) {
    console.error("Chat error:", error);
    const rawMessage = error instanceof Error ? error.message : "Unknown error";
    const message = error instanceof Error && (error.name === "TimeoutError" || error.name === "AbortError")
      ? "Gemini did not respond in time. Try again."
      : rawMessage;
    const status = message.includes("Sign in") ? 401 : 500;
    return new Response(JSON.stringify({ error: message }), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }
});
