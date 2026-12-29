import { cn } from "@/lib/utils";
import { Message, parseCommodityExtractionFromResponse, parseFXExtractionFromResponse, DisplayMode, AssetClass } from "@/types/chat";
import { Bot, User } from "lucide-react";
import ReactMarkdown from "react-markdown";
import { CommodityDataCard } from "./CommodityDataCard";
import { CommodityDataJSON } from "./CommodityDataJSON";
import { FXDataCard } from "./FXDataCard";
import { FXDataJSON } from "./FXDataJSON";
import { useMemo } from "react";

interface ChatMessageProps {
  message: Message;
  displayMode?: DisplayMode;
  assetClass?: AssetClass;
}

export function ChatMessage({ message, displayMode = "card", assetClass = "forex" }: ChatMessageProps) {
  const isUser = message.role === "user";

  const { commoData, fxData, cleanContent } = useMemo(() => {
    if (isUser) return { commoData: null, fxData: null, cleanContent: message.content };
    if (assetClass === "commodities") {
      const result = parseCommodityExtractionFromResponse(message.content);
      if (result.data) return { commoData: result.data, fxData: null, cleanContent: result.cleanContent };
      const fx = parseFXExtractionFromResponse(message.content);
      return { commoData: null, fxData: fx.data, cleanContent: fx.cleanContent };
    }
    const fx = parseFXExtractionFromResponse(message.content);
    if (fx.data) return { commoData: null, fxData: fx.data, cleanContent: fx.cleanContent };
    const result = parseCommodityExtractionFromResponse(message.content);
    return { commoData: result.data, fxData: null, cleanContent: result.cleanContent };
  }, [message.content, isUser, assetClass]);

  return (
    <div
      className={cn(
        "flex gap-2 animate-in fade-in duration-200 sm:gap-3",
        isUser ? "flex-row-reverse" : "flex-row"
      )}
    >
      <div
        className={cn(
          "mt-0.5 hidden h-8 w-8 shrink-0 items-center justify-center rounded-lg sm:flex",
          isUser
            ? "bg-primary text-primary-foreground"
            : "bg-secondary text-foreground"
        )}
      >
        {isUser ? <User className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
      </div>

      <div
        className={cn(
          "max-w-[92%] rounded-xl px-3 py-2.5 sm:max-w-[80%] sm:px-4 sm:py-3",
          isUser
            ? "bg-primary text-primary-foreground"
            : "bg-card border border-border"
        )}
      >
        {isUser ? (
          <p className="text-sm">{message.content}</p>
        ) : (
          <div className="prose prose-sm max-w-none dark:prose-invert">
            <ReactMarkdown
              components={{
                p: ({ children }) => <p className="mb-2 last:mb-0">{children}</p>,
                ul: ({ children }) => (
                  <ul className="list-disc pl-4 mb-2 space-y-1">{children}</ul>
                ),
                ol: ({ children }) => (
                  <ol className="list-decimal pl-4 mb-2 space-y-1">{children}</ol>
                ),
                li: ({ children }) => <li className="text-sm">{children}</li>,
                strong: ({ children }) => (
                  <strong className="font-semibold text-primary">{children}</strong>
                ),
                code: ({ children }) => (
                  <code className="bg-muted px-1.5 py-0.5 rounded text-xs font-mono">{children}</code>
                ),
                h1: ({ children }) => (
                  <h1 className="text-lg font-bold text-foreground mb-2">{children}</h1>
                ),
                h2: ({ children }) => (
                  <h2 className="text-base font-semibold text-foreground mb-2">{children}</h2>
                ),
                h3: ({ children }) => (
                  <h3 className="text-sm font-semibold text-foreground mb-1">{children}</h3>
                ),
              }}
            >
              {cleanContent}
            </ReactMarkdown>

            {fxData && (
              displayMode === "card"
                ? <FXDataCard data={fxData} isForex={assetClass === "forex"} />
                : <FXDataJSON data={fxData} />
            )}
            {commoData && (
              displayMode === "card"
                ? <CommodityDataCard data={commoData} />
                : <CommodityDataJSON data={commoData} />
            )}
          </div>
        )}
      </div>
    </div>
  );
}
