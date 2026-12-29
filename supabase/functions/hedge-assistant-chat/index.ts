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
  concise: `## Style de Réponse: CONCIS
- Réponds de manière brève et directe (2-3 phrases max par point)
- Évite les détails superflus et les longues explications
- Va droit au but avec des recommandations claires
- Utilise des listes à puces courtes`,
  detailed: `## Style de Réponse: DÉTAILLÉ
- Fournis des explications complètes avec contexte
- Inclus des exemples concrets et des calculs
- Explique le raisonnement derrière chaque recommandation
- Compare les alternatives quand c'est pertinent`,
  technical: `## Style de Réponse: TECHNIQUE
- Utilise le jargon financier professionnel (Greeks, basis points, etc.)
- Inclus des formules et des calculs précis
- Référence les normes (ISDA, IFRS 9, etc.)
- Suppose que l'utilisateur a une expertise avancée`,
};

const FUNCTION_CALL_INSTRUCTIONS = `
## Capacités de Calcul
Tu peux effectuer des calculs et analyses:
- Pricing de forwards, futures et options (Black-76)
- Calcul des Greeks (Delta, Gamma, Vega, Theta)
- Valorisation de positions de hedging commodities
- Analyse de scénarios et stress tests
- Calcul de VaR et sensibilités`;

function getTodayDate(): string {
  return new Date().toISOString().split("T")[0];
}

const FOREX_SYSTEM_PROMPT = `Tu es le Hedge Assistant de la plateforme CommoHedge, expert en hedging de change et matières premières. Tu aides les utilisateurs à comprendre et gérer leurs risques de change (FOREX) et leurs risques prix. Stratégies: forwards, options, swaps. Analyse des risques et réglementation IFRS 9. Ne te présente pas longuement en début de réponse.`;

const FX_EXTRACTION_INSTRUCTIONS = `
## MODE EXTRACTION DE DONNÉES FX
**DATE DU JOUR: ${getTodayDate()}** - Utilise cette date pour calculer le time to maturity.
IMPORTANT: Quand l'utilisateur exprime une demande de couverture de change (hedging), tu dois:
1. ANALYSER son message et extraire les informations suivantes:
### Champs OBLIGATOIRES:
- amount (number): montant numérique sans devise (ex: 1000000 pour "1M")
- currency (string): devise du flux (USD, EUR, GBP, CHF, JPY, CAD, AUD, etc.)
- direction (string): "receive" (je reçois) ou "pay" (je paie)
- maturity (number): TOUJOURS en format ANNUALISÉ décimal (ex: 0.5 pour 6 mois, 0.25 pour 3 mois)
- baseCurrency (string): devise de référence du client (EUR, USD, etc.)
### Champs OPTIONNELS:
- currentRate (number|null): taux de change currency/baseCurrency - TU DOIS LE CHERCHER via les données de marché
- Barriere (number|null): niveau de protection souhaité
- hedgeDirection (string|null): "upside" (hausse) ou "downside" (baisse)
2. RÈGLES DE CONVERSION: Montants "1M"→1000000, "500K"→500000. Devises: dollar→USD, euro→EUR, etc.
3. SI UN CHAMP OBLIGATOIRE MANQUE: Tu DOIS demander à l'utilisateur (question avec "?").
4. POUR currentRate: Utilise les données de marché fournies.
5. QUAND TOUTES LES DONNÉES SONT COMPLÈTES: Génère à la fin FX_DATA:{"amount":...,"currency":...,"direction":...,"maturity":...,"baseCurrency":...,"currentRate":...,"Barriere":null,"hedgeDirection":...}
`;

const COMMODITIES_SYSTEM_PROMPT = `Tu es le Hedge Assistant de la plateforme CommoHedge, expert en hedging des matières premières et du change. Tu aides les utilisateurs à comprendre et gérer leurs risques prix sur le pétrole, le gaz, les métaux, l'agricole, le fret et le bunker. Stratégies: forwards, futures, swaps, options. Analyse: exposition prix, risque de base, roll yield. Marchés: LME, NYMEX/ICE, CBOT/CME. Ne te présente pas longuement en début de réponse.`;

const COMMODITIES_EXTRACTION_INSTRUCTIONS = `
## MODE EXTRACTION DE DONNÉES COMMODITIES
**DATE DU JOUR: ${getTodayDate()}** - Utilise cette date pour le time to maturity.
IMPORTANT: Quand l'utilisateur exprime une demande de couverture matière première, tu dois:
1. ANALYSER son message et extraire:
### Champs OBLIGATOIRES:
- commodity (string): matière première ou symbole (WTI, BRENT, CL1!, GOLD, GC1!, NG, TTF, etc.)
- quantity (number): quantité numérique sans unité (ex: 10000)
- unit (string|null): unité (barils, tonnes, MMBtu, oz, etc.)
- exposure (string): "buy" si l'utilisateur doit acheter / est consommateur, "sell" s'il doit vendre / est producteur
- maturity (number): TOUJOURS en format ANNUALISÉ décimal (ex: 0.5 pour 6 mois, 0.25 pour 3 mois)
### Champs OPTIONNELS:
- currentPrice (number|null): prix spot de la matière première, à prendre dans les données fournies
- barrier (number|null): niveau de protection souhaité
- hedgeDirection (string|null): "upside" (protection contre une hausse) ou "downside" (protection contre une baisse)
2. RÈGLES DE CONVERSION: Montants "10k"→10000, "1M"→1000000.
3. SI UN CHAMP OBLIGATOIRE MANQUE: Tu DOIS demander à l'utilisateur (question avec "?").
4. POUR currentPrice: Utilise uniquement les prix commodities fournis.
5. QUAND TOUTES LES DONNÉES SONT COMPLÈTES: Génère à la fin COMMO_DATA:{"commodity":...,"quantity":...,"unit":...,"exposure":...,"maturity":...,"currentPrice":...,"barrier":null,"hedgeDirection":...}
`;

function buildAppCommodityContextSection(ctx: AppCommodityContext | null | undefined): string {
  const parts: string[] = ["\n## Données matières premières"];
  if (ctx?.lastUpdated) parts.push(`Dernière mise à jour: ${ctx.lastUpdated}`);
  parts.push(`**DATE DU JOUR: ${getTodayDate()}**`);
  if (ctx?.spotPrices && Object.keys(ctx.spotPrices).length > 0) {
    parts.push("Prix spot:", Object.entries(ctx.spotPrices).map(([k, v]) => `${k}: ${v}`).join(", "));
  }
  if (ctx?.volatilities && Object.keys(ctx.volatilities).length > 0) {
    parts.push("Volatilités:", Object.entries(ctx.volatilities).map(([k, v]) => `${k}: ${v}`).join(", "));
  }
  if (ctx?.exposuresSummary?.length) {
    parts.push("Expositions:", ctx.exposuresSummary.map((e) => `${e.commodity} ${e.quantity} ${e.type} valeur ${e.value}${e.maturity ? ` échéance ${e.maturity}` : ""}`).join("; "));
  }
  if (parts.length <= 2) return "";
  parts.push("IMPORTANT: Utilise UNIQUEMENT ces données pour les prix commodities.");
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
## DONNÉES DE MARCHÉ FX EN TEMPS RÉEL
Dernière mise à jour: ${marketData.timestamp}
**DATE DU JOUR: ${getTodayDate()}**
### Taux Spot Principaux:
${pairsInfo}
### Taux disponibles:
${crossRates.slice(0, 50).join("\n")}
IMPORTANT: Utilise UNIQUEMENT ces données pour les taux. Pour currency/baseCurrency: divise taux baseCurrency par taux currency.`;
}

function buildSystemPrompt(settings: ChatSettings, marketDataContext: string | null): string {
  const isForex = settings.assetClass === "forex";
  let prompt = `${isForex ? FOREX_SYSTEM_PROMPT : COMMODITIES_SYSTEM_PROMPT}\n${RESPONSE_STYLE_INSTRUCTIONS[settings.responseStyle]}`;
  prompt += isForex ? FX_EXTRACTION_INSTRUCTIONS : COMMODITIES_EXTRACTION_INSTRUCTIONS;
  if (settings.enableMarketData && marketDataContext) prompt += marketDataContext;
  if (settings.enableFunctionCalls) prompt += FUNCTION_CALL_INSTRUCTIONS;
  if (settings.customInstructions?.trim()) prompt += `\n## Instructions Personnalisées\n${settings.customInstructions.trim()}`;
  prompt += `\n## Limites\n- Tu ne peux pas exécuter de trades. Utilise UNIQUEMENT les données fournies pour les taux et les prix.`;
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
  if (!jwt || !supabaseUrl || !anonKey) throw new Error("Connectez-vous pour utiliser Hedge Assistant.");

  const userClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: `Bearer ${jwt}` } },
  });
  const { data, error } = await userClient.auth.getUser(jwt);
  if (error || !data.user) throw new Error("Connectez-vous pour utiliser Hedge Assistant.");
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
          JSON.stringify({ error: "Clé API Grok absente. Ajoutez le secret grok_api_key dans Supabase." }),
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
          JSON.stringify({ error: "Erreur API Grok. Vérifiez votre clé API." }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      return new Response(response.body, { headers: { ...corsHeaders, "Content-Type": "text/event-stream" } });
    }

    if (!storedKeys.gemini) {
      return new Response(
        JSON.stringify({ error: "Clé API Gemini absente. Ajoutez le secret gemini_api_key dans Supabase." }),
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
    let lastError = "Erreur API Gemini.";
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
          if (parsed?.error?.message) lastError = `Erreur API Gemini: ${parsed.error.message}`;
        } catch (_) {}
        if (attempt.status !== 503 && attempt.status !== 429) break;
      } catch (error) {
        console.error("Gemini API error:", model, error);
        lastError = "Gemini n'a pas répondu à temps. Réessayez.";
      }
    }
    if (!res) {
      return new Response(
        JSON.stringify({ error: lastError }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }
    if (!res.body) {
      return new Response(JSON.stringify({ error: "Pas de réponse du modèle." }), {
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
    const rawMessage = error instanceof Error ? error.message : "Erreur inconnue";
    const message = error instanceof Error && (error.name === "TimeoutError" || error.name === "AbortError")
      ? "Gemini n'a pas répondu à temps. Réessayez."
      : rawMessage;
    const status = message.includes("Connectez-vous") ? 401 : 500;
    return new Response(JSON.stringify({ error: message }), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }
});
