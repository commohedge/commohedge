import { supabase } from "@/lib/supabase";
import type { AssetClass, Message } from "@/types/chat";

export interface ChatConversation {
  id: string;
  title: string;
  assetClass: AssetClass;
  updatedAt: string;
}

interface ConversationRow {
  id: string;
  title: string;
  asset_class: string;
  updated_at: string;
}

interface MessageRow {
  role: string;
  content: string;
}

export function conversationTitle(text: string): string {
  const compact = text.replace(/\s+/g, " ").trim();
  if (!compact) return "New chat";
  return compact.length > 72 ? `${compact.slice(0, 69)}…` : compact;
}

export function historyErrorMessage(error: { message?: string; code?: string } | null): string {
  const message = error?.message ?? "";
  const code = error?.code ?? "";
  if (
    code === "42P01" ||
    code === "PGRST205" ||
    message.includes("hedge_assistant_conversations") ||
    message.includes("hedge_assistant_messages") ||
    message.includes("schema cache")
  ) {
    return "History unavailable.";
  }
  return message || "Unable to load chat history.";
}

function asAssetClass(value: string): AssetClass {
  return value === "commodities" ? "commodities" : "forex";
}

async function requireUserId(): Promise<string> {
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) throw new Error("Sign in to load chat history.");
  return data.user.id;
}

export async function listConversations(): Promise<ChatConversation[]> {
  const userId = await requireUserId();
  const { data, error } = await supabase
    .from("hedge_assistant_conversations")
    .select("id, title, asset_class, updated_at")
    .eq("user_id", userId)
    .order("updated_at", { ascending: false })
    .limit(50);

  if (error) throw error;
  return ((data ?? []) as ConversationRow[]).map((row) => ({
    id: row.id,
    title: row.title,
    assetClass: asAssetClass(row.asset_class),
    updatedAt: row.updated_at,
  }));
}

export async function loadConversationMessages(conversationId: string): Promise<Message[]> {
  const userId = await requireUserId();
  const { data, error } = await supabase
    .from("hedge_assistant_messages")
    .select("role, content")
    .eq("conversation_id", conversationId)
    .eq("user_id", userId)
    .order("created_at", { ascending: true });

  if (error) throw error;
  return ((data ?? []) as MessageRow[])
    .filter((row) => row.role === "user" || row.role === "assistant")
    .map((row) => ({
      role: row.role as Message["role"],
      content: row.content,
    }));
}

export async function createConversation(title: string, assetClass: AssetClass): Promise<ChatConversation> {
  const userId = await requireUserId();
  const { data, error } = await supabase
    .from("hedge_assistant_conversations")
    .insert({
      user_id: userId,
      title,
      asset_class: assetClass,
    })
    .select("id, title, asset_class, updated_at")
    .single();

  if (error) throw error;
  const row = data as ConversationRow;
  return {
    id: row.id,
    title: row.title,
    assetClass: asAssetClass(row.asset_class),
    updatedAt: row.updated_at,
  };
}

export async function saveConversationMessage(
  conversationId: string,
  message: Message,
): Promise<void> {
  const userId = await requireUserId();
  const { error } = await supabase.from("hedge_assistant_messages").insert({
    conversation_id: conversationId,
    user_id: userId,
    role: message.role,
    content: message.content,
  });
  if (error) throw error;

  const { error: touchError } = await supabase
    .from("hedge_assistant_conversations")
    .update({ updated_at: new Date().toISOString() })
    .eq("id", conversationId)
    .eq("user_id", userId);
  if (touchError) throw touchError;
}

export async function updateConversationAssetClass(
  conversationId: string,
  assetClass: AssetClass,
): Promise<void> {
  const userId = await requireUserId();
  const { error } = await supabase
    .from("hedge_assistant_conversations")
    .update({ asset_class: assetClass, updated_at: new Date().toISOString() })
    .eq("id", conversationId)
    .eq("user_id", userId);
  if (error) throw error;
}

export async function deleteConversation(conversationId: string): Promise<void> {
  const userId = await requireUserId();
  const { error } = await supabase
    .from("hedge_assistant_conversations")
    .delete()
    .eq("id", conversationId)
    .eq("user_id", userId);
  if (error) throw error;
}
