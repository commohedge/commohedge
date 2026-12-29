import { useState, useCallback, useRef, useEffect } from "react";
import { Message, ChatSettings, DEFAULT_SETTINGS, AppCommodityContext, DisplayMode } from "@/types/chat";
import { config } from "@/config/environment";
import { supabase } from "@/lib/supabase";
import { toast } from "sonner";
import {
  conversationTitle,
  createConversation,
  deleteConversation as deleteStoredConversation,
  historyErrorMessage,
  listConversations,
  loadConversationMessages,
  saveConversationMessage,
  updateConversationAssetClass,
  type ChatConversation,
} from "@/services/hedgeChatHistory";

const CHAT_SETTINGS_STORAGE_KEY = "hedge-assistant-chat-settings";

function loadStoredChatSettings(): ChatSettings {
  try {
    const raw = localStorage.getItem(CHAT_SETTINGS_STORAGE_KEY);
    let parsed: Partial<ChatSettings> & { fxDisplayMode?: DisplayMode } = {};
    if (raw) parsed = JSON.parse(raw) as Partial<ChatSettings> & { fxDisplayMode?: DisplayMode };
    const merged: ChatSettings = {
      ...DEFAULT_SETTINGS,
      ...parsed,
      displayMode: parsed.displayMode ?? parsed.fxDisplayMode ?? DEFAULT_SETTINGS.displayMode,
      provider: parsed.provider === "grok" ? "grok" : "gemini",
      assetClass: parsed.assetClass === "commodities" ? "commodities" : "forex",
    };
    return merged;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

const SUPABASE_CHAT_BASE = import.meta.env.VITE_SUPABASE_CHAT_URL || config.supabase.url;
const SUPABASE_CHAT_KEY = import.meta.env.VITE_SUPABASE_CHAT_ANON_KEY || config.supabase.anonKey;
const CHAT_URL = `${SUPABASE_CHAT_BASE}/functions/v1/hedge-assistant-chat`;

export interface UseHedgeChatOptions {
  appCommodityContext?: AppCommodityContext | null;
}

export function useHedgeChat(options?: UseHedgeChatOptions) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [settings, setSettingsState] = useState<ChatSettings>(loadStoredChatSettings);
  const [conversations, setConversations] = useState<ChatConversation[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [historyError, setHistoryError] = useState<string | null>(null);
  const appContextRef = useRef<AppCommodityContext | null | undefined>(options?.appCommodityContext);
  appContextRef.current = options?.appCommodityContext;
  const activeConversationIdRef = useRef<string | null>(null);
  const viewEpochRef = useRef(0);
  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  const setActiveConversation = (id: string | null) => {
    activeConversationIdRef.current = id;
    setActiveConversationId(id);
  };

  const refreshConversations = useCallback(async () => {
    const rows = await listConversations();
    setConversations(rows);
    return rows;
  }, []);

  const openConversation = useCallback(async (conversation: ChatConversation, epoch: number) => {
    const stored = await loadConversationMessages(conversation.id);
    if (viewEpochRef.current !== epoch) return;
    setActiveConversation(conversation.id);
    setMessages(stored);
    setSettingsState((prev) => (
      prev.assetClass === conversation.assetClass ? prev : { ...prev, assetClass: conversation.assetClass }
    ));
  }, []);

  useEffect(() => {
    let cancelled = false;

    const loadHistory = async () => {
      const epoch = ++viewEpochRef.current;
      setHistoryLoading(true);
      setHistoryError(null);
      setMessages([]);
      setActiveConversation(null);
      try {
        const rows = await listConversations();
        if (cancelled || viewEpochRef.current !== epoch) return;
        setConversations(rows);
        if (rows[0]) await openConversation(rows[0], epoch);
      } catch (error) {
        if (cancelled || viewEpochRef.current !== epoch) return;
        const message = historyErrorMessage(error as { message?: string; code?: string });
        setHistoryError(message);
        setConversations([]);
      } finally {
        if (!cancelled && viewEpochRef.current === epoch) setHistoryLoading(false);
      }
    };

    void loadHistory();
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT" || (event === "INITIAL_SESSION" && !session)) {
        viewEpochRef.current += 1;
        setConversations([]);
        setMessages([]);
        setActiveConversation(null);
        setHistoryError(null);
        setHistoryLoading(false);
        return;
      }
      if (event === "SIGNED_IN" || event === "USER_UPDATED" || event === "INITIAL_SESSION") {
        void loadHistory();
      }
    });

    return () => {
      cancelled = true;
      data.subscription.unsubscribe();
    };
  }, [openConversation]);

  const setSettings = useCallback((next: ChatSettings) => {
    setSettingsState(next);
    const conversationId = activeConversationIdRef.current;
    if (conversationId && next.assetClass !== settingsRef.current.assetClass) {
      void updateConversationAssetClass(conversationId, next.assetClass).catch((error) => {
        console.error("Chat history asset class:", error);
      });
    }
  }, []);

  const saveSettingsToStorage = useCallback(() => {
    try {
      localStorage.setItem(CHAT_SETTINGS_STORAGE_KEY, JSON.stringify({
        responseStyle: settings.responseStyle,
        enableMarketData: settings.enableMarketData,
        enableFunctionCalls: settings.enableFunctionCalls,
        customInstructions: settings.customInstructions,
        displayMode: settings.displayMode,
        provider: settings.provider,
        assetClass: settings.assetClass,
      }));
      toast.success("Settings saved");
    } catch {
      toast.error("Could not save settings");
    }
  }, [settings]);

  const sendMessage = useCallback(async (input: string) => {
    if (!input.trim() || isLoading || historyLoading) return;

    const epoch = viewEpochRef.current;
    const userMessage: Message = { role: "user", content: input.trim() };
    const priorMessages = messages;
    setMessages((prev) => [...prev, userMessage]);
    setIsLoading(true);

    let assistantContent = "";
    let conversationId = activeConversationIdRef.current;

    const updateAssistant = (chunk: string) => {
      if (viewEpochRef.current !== epoch) return;
      assistantContent += chunk;
      setMessages((prev) => {
        const last = prev[prev.length - 1];
        if (last?.role === "assistant") {
          return prev.map((m, i) =>
            i === prev.length - 1 ? { ...m, content: assistantContent } : m
          );
        }
        return [...prev, { role: "assistant", content: assistantContent }];
      });
    };

    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const accessToken = sessionData.session?.access_token;
      if (!accessToken) throw new Error("Sign in to use Hedge Assistant.");

      try {
        if (!conversationId) {
          const created = await createConversation(conversationTitle(userMessage.content), settings.assetClass);
          if (viewEpochRef.current !== epoch) return;
          conversationId = created.id;
          setActiveConversation(created.id);
          setConversations((prev) => [created, ...prev.filter((item) => item.id !== created.id)]);
          setHistoryError(null);
        }
        await saveConversationMessage(conversationId, userMessage);
      } catch (historyError) {
        conversationId = activeConversationIdRef.current;
        const message = historyErrorMessage(historyError as { message?: string; code?: string });
        setHistoryError(message);
        toast.error(message);
      }

      const response = await fetch(CHAT_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
          apikey: SUPABASE_CHAT_KEY,
        },
        body: JSON.stringify({
          messages: [...priorMessages, userMessage],
          settings,
          appCommodityContext: appContextRef.current ?? undefined
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `Error ${response.status}`);
      }

      if (!response.body) {
        throw new Error("No response from the server");
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      const processLine = (line: string) => {
        if (line.endsWith("\r")) line = line.slice(0, -1);
        if (line.startsWith(":") || line.trim() === "") return false;
        if (!line.startsWith("data: ")) return false;
        const jsonStr = line.slice(6).trim();
        if (jsonStr === "[DONE]") return true;
        try {
          const parsed = JSON.parse(jsonStr);
          const content = parsed.choices?.[0]?.delta?.content;
          if (content) updateAssistant(content);
        } catch {
          return "retry";
        }
        return false;
      };

      while (true) {
        const { done, value } = await reader.read();
        if (value) buffer += decoder.decode(value, { stream: true });

        let newlineIndex: number;
        while ((newlineIndex = buffer.indexOf("\n")) !== -1) {
          const line = buffer.slice(0, newlineIndex);
          buffer = buffer.slice(newlineIndex + 1);
          const result = processLine(line);
          if (result === true) break;
          if (result === "retry") {
            buffer = line + "\n" + buffer;
            break;
          }
        }

        if (done) {
          while (buffer.trim()) {
            const lineEnd = buffer.indexOf("\n");
            const line = lineEnd === -1 ? buffer : buffer.slice(0, lineEnd);
            buffer = lineEnd === -1 ? "" : buffer.slice(lineEnd + 1);
            const result = processLine(line);
            if (result === true) break;
            if (result === "retry" || (lineEnd === -1 && line.trim())) break;
          }
          break;
        }
      }

      if (assistantContent && conversationId && viewEpochRef.current === epoch) {
        await saveConversationMessage(conversationId, { role: "assistant", content: assistantContent });
        await refreshConversations();
      }
    } catch (error) {
      console.error("Chat error:", error);
      const message = error instanceof Error ? error.message : "Something went wrong";
      toast.error(message);
      if (viewEpochRef.current === epoch) {
        setMessages((prev) => {
          const last = prev[prev.length - 1];
          const withoutEmptyAssistant = last?.role === "assistant" && !last.content ? prev.slice(0, -1) : prev;
          return [...withoutEmptyAssistant, { role: "assistant", content: message }];
        });
      }
      if (conversationId) {
        try {
          await refreshConversations();
        } catch {
          // The visible error already covers the failed turn.
        }
      }
    } finally {
      if (viewEpochRef.current === epoch) setIsLoading(false);
    }
  }, [messages, isLoading, historyLoading, settings, refreshConversations]);

  const startNewConversation = useCallback(() => {
    if (isLoading) return;
    viewEpochRef.current += 1;
    setActiveConversation(null);
    setMessages([]);
  }, [isLoading]);

  const selectConversation = useCallback(async (conversationId: string) => {
    if (isLoading || conversationId === activeConversationIdRef.current) return;
    const conversation = conversations.find((item) => item.id === conversationId);
    if (!conversation) return;
    const epoch = ++viewEpochRef.current;
    setHistoryLoading(true);
    try {
      await openConversation(conversation, epoch);
      setHistoryError(null);
    } catch (error) {
      const message = historyErrorMessage(error as { message?: string; code?: string });
      setHistoryError(message);
      toast.error(message);
    } finally {
      if (viewEpochRef.current === epoch) setHistoryLoading(false);
    }
  }, [conversations, isLoading, openConversation]);

  const deleteConversation = useCallback(async (conversationId: string) => {
    if (isLoading) return;
    try {
      await deleteStoredConversation(conversationId);
      const remaining = conversations.filter((item) => item.id !== conversationId);
      setConversations(remaining);
      if (activeConversationIdRef.current === conversationId) {
        const epoch = ++viewEpochRef.current;
        setActiveConversation(null);
        setMessages([]);
        if (remaining[0]) await openConversation(remaining[0], epoch);
      }
      toast.success("Chat deleted");
    } catch (error) {
      const message = historyErrorMessage(error as { message?: string; code?: string });
      toast.error(message);
    }
  }, [conversations, isLoading, openConversation]);

  const clearMessages = useCallback(() => {
    startNewConversation();
  }, [startNewConversation]);

  return {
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
  };
}
