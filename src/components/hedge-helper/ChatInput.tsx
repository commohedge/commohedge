import { useState, FormEvent, KeyboardEvent } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Send, Loader2 } from "lucide-react";

interface ChatInputProps {
  onSend: (message: string) => void;
  isLoading: boolean;
  placeholder?: string;
}

export function ChatInput({ onSend, isLoading, placeholder = "Ask about commodity hedging..." }: ChatInputProps) {
  const [input, setInput] = useState("");

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (input.trim() && !isLoading) {
      onSend(input);
      setInput("");
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (e.nativeEvent.isComposing || e.keyCode === 229) return;
      e.currentTarget.form?.requestSubmit();
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex items-end gap-2 sm:gap-3">
      <label htmlFor="hedge-chat-input" className="sr-only">Message</label>
      <Textarea
        id="hedge-chat-input"
        name="message"
        value={input}
        onChange={(e) => setInput(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        disabled={isLoading}
        enterKeyHint="send"
        autoComplete="off"
        className="min-h-[48px] max-h-[160px] resize-none bg-secondary border-border text-base focus:ring-primary sm:min-h-[52px] sm:text-sm"
        rows={1}
      />
      <Button
        type="submit"
        disabled={!input.trim() || isLoading}
        size="icon"
        aria-label="Send"
        className="h-12 w-12 shrink-0 bg-primary hover:bg-primary/90 sm:h-[52px] sm:w-[52px]"
      >
        {isLoading ? (
          <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
        ) : (
          <Send className="h-5 w-5" aria-hidden="true" />
        )}
      </Button>
    </form>
  );
}
