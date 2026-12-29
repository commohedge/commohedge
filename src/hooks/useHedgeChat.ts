import { useState, useCallback, useRef } from "react";
import { Message, ChatSettings, DEFAULT_SETTINGS, AppCommodityContext, DisplayMode } from "@/types/chat";
import { config } from "@/config/environment";
import { supabase } from "@/lib/supabase";
import { toast } from "sonner";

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
  const [settings, setSettings] = useState<ChatSettings>(loadStoredChatSettings);
  const appContextRef = useRef<AppCommodityContext | null | undefined>(options?.appCommodityContext);
  appContextRef.current = options?.appCommodityContext;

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
      toast.success("Paramètres enregistrés");
    } catch {
      toast.error("Erreur lors de l'enregistrement");
    }
  }, [settings]);

  const sendMessage = useCallback(async (input: string) => {
    if (!input.trim() || isLoading) return;

    const userMessage: Message = { role: "user", content: input.trim() };
    setMessages((prev) => [...prev, userMessage]);
    setIsLoading(true);

    let assistantContent = "";

    const updateAssistant = (chunk: string) => {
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
      if (!accessToken) throw new Error("Connectez-vous pour utiliser Hedge Assistant.");

      const response = await fetch(CHAT_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
          apikey: SUPABASE_CHAT_KEY,
        },
        body: JSON.stringify({
          messages: [...messages, userMessage],
          settings,
          appCommodityContext: appContextRef.current ?? undefined
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `Erreur ${response.status}`);
      }

      if (!response.body) {
        throw new Error("Pas de réponse du serveur");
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
    } catch (error) {
      console.error("Chat error:", error);
      const message = error instanceof Error ? error.message : "Une erreur est survenue";
      toast.error(message);
      setMessages((prev) => {
        const last = prev[prev.length - 1];
        const withoutEmptyAssistant = last?.role === "assistant" && !last.content ? prev.slice(0, -1) : prev;
        return [...withoutEmptyAssistant, { role: "assistant", content: message }];
      });
    } finally {
      setIsLoading(false);
    }
  }, [messages, isLoading, settings]);

  const clearMessages = useCallback(() => {
    setMessages([]);
  }, []);

  return { messages, isLoading, sendMessage, clearMessages, settings, setSettings, saveSettingsToStorage };
}
