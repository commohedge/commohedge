import { useRef, useEffect, useMemo, useState, useCallback } from "react";
import { useHedgeChat } from "@/hooks/useHedgeChat";
import { useCommodityData } from "@/hooks/useCommodityData";
import type { AppCommodityContext } from "@/types/chat";
import {
  ChatMessage,
  ChatInput,
  TypingIndicator,
  MarketDataPanel,
  ChatSettingsPanel,
  ChatHistoryPanel,
  ChatHistoryDrawer,
  ChatMarketDialog,
} from "@/components/hedge-helper";
import { Bot, History, LineChart, Trash2, TrendingUp, Shield, BarChart3, Rocket } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Layout } from "@/components/Layout";
import "@/components/hedge-helper/chat-history.css";

const QUICK_ACTIONS = [
  { icon: Shield, label: "FX hedging strategies", prompt: "What are the main FX hedging strategies for a company exposed to EUR/USD risk?" },
  { icon: TrendingUp, label: "Forwards vs options", prompt: "Compare forwards and options for hedging an FX or commodity exposure. What are the advantages and drawbacks of each?" },
  { icon: BarChart3, label: "Analyze my risk", prompt: "How can I assess my FX or commodity price exposure? Which indicators should I monitor?" },
  { icon: Shield, label: "Commodity hedging", prompt: "Which hedging strategies fit a crude oil (WTI/Brent) or gas exposure? How should basis risk and roll yield be managed?" },
];

const STRATEGY_PROMPT_FX = "I want to start an FX hedge. Help me define the parameters: amount, currency, pay or receive, maturity, and base currency.";

const STRATEGY_PROMPT_COMMO = "I want to start a commodity hedge on oil, gas, metals, or agriculture. Help me define the parameters.";

const HISTORY_COLLAPSED_KEY = "hedge-assistant-history-collapsed";

function buildAppCommodityContext(
  spotPrices: Record<string, number>,
  lastUpdated: string | undefined,
  exposures: Array<{ commodity: string; quantity: number; type: string; totalValue: number; maturity?: Date }>
): AppCommodityContext {
  return {
    spotPrices: Object.keys(spotPrices).length > 0 ? spotPrices : undefined,
    lastUpdated,
    exposuresSummary: exposures.length > 0 ? exposures.map((e) => ({
      commodity: e.commodity,
      quantity: e.quantity,
      type: e.type,
      value: e.totalValue,
      maturity: e.maturity instanceof Date ? e.maturity.toISOString().slice(0, 10) : undefined
    })) : undefined
  };
}

function useDesktopHistory() {
  const [desktop, setDesktop] = useState(() => window.matchMedia("(min-width: 1024px)").matches);
  useEffect(() => {
    const media = window.matchMedia("(min-width: 1024px)");
    const onChange = () => setDesktop(media.matches);
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, []);
  return desktop;
}

export default function HedgeHelper() {
  const { exposures } = useCommodityData();
  const [liveSpots, setLiveSpots] = useState<Record<string, number>>({});
  const [liveUpdatedAt, setLiveUpdatedAt] = useState<string | undefined>();
  const [historyOpen, setHistoryOpen] = useState(false);
  const [marketOpen, setMarketOpen] = useState(false);
  const [historyCollapsed, setHistoryCollapsed] = useState(() => {
    try {
      return localStorage.getItem(HISTORY_COLLAPSED_KEY) === "1";
    } catch {
      return false;
    }
  });
  const desktopHistory = useDesktopHistory();

  const toggleHistoryCollapsed = useCallback(() => {
    setHistoryCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(HISTORY_COLLAPSED_KEY, next ? "1" : "0");
      } catch {
        // Collapse still works for this session if storage is unavailable.
      }
      return next;
    });
  }, []);

  const handleLiveSpots = useCallback((spots: Record<string, number>, updatedAt: string) => {
    setLiveSpots(spots);
    setLiveUpdatedAt(updatedAt);
  }, []);

  const appCommodityContext = useMemo(
    () => buildAppCommodityContext(liveSpots, liveUpdatedAt, exposures),
    [liveSpots, liveUpdatedAt, exposures]
  );
  const {
    messages,
    isLoading,
    sendMessage,
    clearMessages,
    settings,
    setSettings,
    saveSettingsToStorage,
    conversations,
    activeConversationId,
    historyLoading,
    historyError,
    startNewConversation,
    selectConversation,
    deleteConversation,
  } = useHedgeChat({ appCommodityContext });
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const latestMessageRef = useRef<HTMLDivElement>(null);
  const isCommodities = settings.assetClass === "commodities";
  const busy = isLoading || historyLoading;

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    if (CSS.supports("scroll-initial-target", "nearest")) return;
    latestMessageRef.current?.scrollIntoView({ behavior: "instant", block: "end" });
  }, [activeConversationId, historyLoading]);

  const historyPanel = (
    <ChatHistoryPanel
      conversations={conversations}
      activeConversationId={activeConversationId}
      loading={historyLoading}
      error={historyError}
      disabled={busy}
      embedded={!desktopHistory}
      collapsed={desktopHistory && historyCollapsed}
      onToggleCollapsed={toggleHistoryCollapsed}
      onSelect={(id) => {
        void selectConversation(id);
        setHistoryOpen(false);
      }}
      onNew={() => {
        startNewConversation();
        setHistoryOpen(false);
      }}
      onDelete={(id) => {
        void deleteConversation(id);
      }}
    />
  );

  return (
    <Layout
      title="Hedge Assistant"
      breadcrumbs={[{ label: "Hedge Assistant" }]}
    >
      <div className={`hedge-shell rounded-lg border border-border bg-background${desktopHistory && historyCollapsed ? " hedge-shell--history-collapsed" : ""}`}>
        {desktopHistory ? historyPanel : (
          <ChatHistoryDrawer open={historyOpen} onOpenChange={setHistoryOpen}>
            {historyPanel}
          </ChatHistoryDrawer>
        )}

        <div className="hedge-shell__chat">
          <header className="hedge-chat-header">
            <div className="hedge-chat-header__title">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary">
                <Bot className="h-5 w-5 text-primary-foreground" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <h1 className="text-foreground">Hedge Assistant</h1>
                <p className="hedge-chat-header__subtitle">FX and commodity hedging assistant</p>
              </div>
            </div>
            <div className="hedge-chat-header__actions">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="hedge-history-open text-muted-foreground hover:text-foreground"
                aria-label="History"
                aria-expanded={historyOpen}
                aria-controls="chat-history-drawer"
                onClick={() => setHistoryOpen(true)}
              >
                <History className="h-4 w-4" aria-hidden="true" />
                <span className="hedge-action-label">History</span>
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="hedge-market-open text-muted-foreground hover:text-foreground"
                aria-label="Market data"
                aria-expanded={marketOpen}
                aria-controls="hedge-market-dialog"
                onClick={() => setMarketOpen(true)}
              >
                <LineChart className="h-4 w-4" aria-hidden="true" />
                <span className="hedge-action-label">Market</span>
              </Button>
              <ChatSettingsPanel settings={settings} onSettingsChange={setSettings} onSave={saveSettingsToStorage} />
              {messages.length > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={clearMessages}
                  aria-label="Clear chat"
                  className="text-muted-foreground hover:text-foreground"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                  <span className="hedge-action-label">Clear</span>
                </Button>
              )}
            </div>
          </header>

          <div className="hedge-thread">
            {historyLoading ? (
              <p className="text-sm text-muted-foreground">Loading conversation…</p>
            ) : messages.length === 0 ? (
              <div className="hedge-welcome">
                <div className="hedge-welcome__intro">
                  <h2 className="font-bold text-foreground">
                    Welcome to <span className="text-primary">Hedge Assistant</span>
                  </h2>
                  <p>
                    Ask about FX or commodity hedging, or choose an action.
                  </p>
                </div>

                <div className="hedge-welcome__actions">
                  {QUICK_ACTIONS.map((action) => (
                    <button
                      key={action.label}
                      type="button"
                      onClick={() => sendMessage(action.prompt)}
                      className="flex items-center gap-3 bg-card border border-border rounded-xl hover:border-primary/50 hover:bg-secondary/50 transition-all text-left group"
                    >
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-secondary group-hover:bg-primary/20 transition-colors">
                        <action.icon className="h-4 w-4 text-primary" aria-hidden="true" />
                      </div>
                      <span className="text-sm font-medium text-foreground">{action.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-4 max-w-3xl mx-auto">
                <div className="flex justify-end">
                  <button
                    type="button"
                    className="text-xs text-muted-foreground underline-offset-2 hover:underline"
                    onClick={() => latestMessageRef.current?.focus()}
                  >
                    Jump to latest message
                  </button>
                </div>
                {messages.map((message, index) => {
                  const latest = index === messages.length - 1;
                  return (
                    <div
                      key={`${activeConversationId ?? "new"}-${index}`}
                      ref={latest ? latestMessageRef : undefined}
                      className={latest ? "hedge-thread__latest" : undefined}
                      tabIndex={latest ? -1 : undefined}
                    >
                      <ChatMessage
                        message={message}
                        displayMode={settings.displayMode}
                        assetClass={settings.assetClass}
                      />
                    </div>
                  );
                })}
                {isLoading && messages[messages.length - 1]?.role === "user" && (
                  <TypingIndicator />
                )}
                <div ref={messagesEndRef} />
              </div>
            )}
          </div>

          <div className="hedge-composer shrink-0">
            <div className="max-w-3xl mx-auto space-y-2">
              <Button
                onClick={() => sendMessage(isCommodities ? STRATEGY_PROMPT_COMMO : STRATEGY_PROMPT_FX)}
                disabled={busy}
                className="hedge-composer__strategy gap-2 bg-primary hover:bg-primary/90"
              >
                <Rocket className="h-4 w-4" aria-hidden="true" />
                Start a {isCommodities ? "commodity" : "FX"} hedge
              </Button>
              <ChatInput
                onSend={sendMessage}
                isLoading={busy}
                placeholder={isCommodities
                  ? "Ask about commodity hedging..."
                  : "Ask about FX hedging..."}
              />
            </div>
          </div>
        </div>

        {desktopHistory ? (
          <div className="hedge-market border-l border-border">
            <MarketDataPanel assetClass={settings.assetClass} onLiveSpots={handleLiveSpots} />
          </div>
        ) : (
          <ChatMarketDialog open={marketOpen} onOpenChange={setMarketOpen}>
            <MarketDataPanel assetClass={settings.assetClass} onLiveSpots={handleLiveSpots} />
          </ChatMarketDialog>
        )}
      </div>
    </Layout>
  );
}
