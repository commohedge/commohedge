import { useRef, useState } from "react";
import { MessageSquarePlus, PanelLeftClose, PanelLeftOpen, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { ChatConversation } from "@/services/hedgeChatHistory";

interface ChatHistoryPanelProps {
  conversations: ChatConversation[];
  activeConversationId: string | null;
  loading: boolean;
  error: string | null;
  disabled?: boolean;
  embedded?: boolean;
  collapsed?: boolean;
  onToggleCollapsed?: () => void;
  onSelect: (conversationId: string) => void;
  onNew: () => void;
  onDelete: (conversationId: string) => void;
}

function formatUpdatedAt(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function ChatHistoryPanel({
  conversations,
  activeConversationId,
  loading,
  error,
  disabled = false,
  embedded = false,
  collapsed = false,
  onToggleCollapsed,
  onSelect,
  onNew,
  onDelete,
}: ChatHistoryPanelProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [pendingDelete, setPendingDelete] = useState<ChatConversation | null>(null);

  const openDeleteDialog = (conversation: ChatConversation) => {
    setPendingDelete(conversation);
    dialogRef.current?.showModal();
  };

  if (collapsed && !embedded) {
    return (
      <nav className="hedge-history hedge-history--collapsed" aria-label="Chat history">
        <button
          type="button"
          className="hedge-history__icon"
          aria-label="Expand history"
          aria-expanded="false"
          onClick={onToggleCollapsed}
        >
          <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          className="hedge-history__icon"
          aria-label="New chat"
          onClick={onNew}
          disabled={disabled}
        >
          <MessageSquarePlus className="h-4 w-4" aria-hidden="true" />
        </button>
      </nav>
    );
  }

  return (
    <nav className={embedded ? "flex h-full min-h-0 flex-col" : "hedge-history"} aria-label="Chat history">
      <div className="hedge-history__header">
        <h2>History</h2>
        <div className="hedge-history__header-actions">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onNew}
            disabled={disabled}
            aria-label="New chat"
            className="hedge-history__icon"
          >
            <MessageSquarePlus className="h-4 w-4" aria-hidden="true" />
          </Button>
          {!embedded && onToggleCollapsed && (
            <button
              type="button"
              className="hedge-history__icon"
              aria-label="Collapse history"
              aria-expanded="true"
              onClick={onToggleCollapsed}
            >
              <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      <div className="hedge-history__list">
        {loading && <p className="hedge-history__status">Loading history…</p>}
        {!loading && error && <p className="hedge-history__status hedge-history__status--error">{error}</p>}
        {!loading && !error && conversations.length === 0 && (
          <p className="hedge-history__status">No saved chats yet.</p>
        )}
        {!loading && !error && conversations.length > 0 && (
          <ul>
            {conversations.map((conversation) => {
              const active = conversation.id === activeConversationId;
              const updated = formatUpdatedAt(conversation.updatedAt);
              return (
                <li key={conversation.id} className="hedge-history__item">
                  <button
                    type="button"
                    onClick={() => onSelect(conversation.id)}
                    disabled={disabled}
                    aria-current={active ? "true" : undefined}
                    title={updated ? `${conversation.title} · ${updated}` : conversation.title}
                    className={active ? "hedge-history__chat hedge-history__chat--active" : "hedge-history__chat"}
                  >
                    <span>{conversation.title}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openDeleteDialog(conversation)}
                    disabled={disabled}
                    aria-label={`Delete ${conversation.title}`}
                    className="hedge-history__delete"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <dialog
        ref={dialogRef}
        className="chat-confirm"
        aria-labelledby="delete-chat-title"
        onClose={(event) => {
          const value = event.currentTarget.returnValue;
          event.currentTarget.returnValue = "";
          const target = pendingDelete;
          setPendingDelete(null);
          if (value === "delete" && target) onDelete(target.id);
        }}
      >
        <h1 id="delete-chat-title" className="text-lg font-semibold">Delete this chat?</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {pendingDelete
            ? `"${pendingDelete.title}" will be removed from your account history.`
            : "This chat will be removed from your account history."}
        </p>
        <form method="dialog" className="chat-confirm__actions">
          <button
            value="delete"
            className="inline-flex h-9 items-center rounded-md bg-destructive px-3 text-sm font-medium text-destructive-foreground"
          >
            Delete
          </button>
          <button
            value="cancel"
            autoFocus
            className="inline-flex h-9 items-center rounded-md border border-border px-3 text-sm font-medium"
          >
            Cancel
          </button>
        </form>
      </dialog>
    </nav>
  );
}
