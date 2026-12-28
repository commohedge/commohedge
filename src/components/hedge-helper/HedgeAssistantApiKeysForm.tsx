import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import type { ChatProvider } from "@/types/chat";

interface HedgeAssistantApiKeysFormProps {
  provider: ChatProvider;
  onProviderChange: (provider: ChatProvider) => void;
}

export function HedgeAssistantApiKeysForm({ provider, onProviderChange }: HedgeAssistantApiKeysFormProps) {
  return (
    <div className="space-y-4">
      <div className="space-y-3">
        <Label className="text-sm font-medium">Modèle</Label>
        <RadioGroup
          value={provider}
          onValueChange={(value) => onProviderChange(value as ChatProvider)}
          className="grid grid-cols-2 gap-2"
        >
          <div className={`flex items-center space-x-3 rounded-lg border p-3 ${provider === "gemini" ? "border-primary bg-primary/5" : "border-border"}`}>
            <RadioGroupItem value="gemini" id="provider-gemini" />
            <Label htmlFor="provider-gemini" className="font-medium cursor-pointer">Gemini</Label>
          </div>
          <div className={`flex items-center space-x-3 rounded-lg border p-3 ${provider === "grok" ? "border-primary bg-primary/5" : "border-border"}`}>
            <RadioGroupItem value="grok" id="provider-grok" />
            <Label htmlFor="provider-grok" className="font-medium cursor-pointer">Grok</Label>
          </div>
        </RadioGroup>
      </div>
      <p className="text-xs text-muted-foreground">
        Les clés Gemini et Grok sont lues depuis les secrets Supabase. Le chatbot les appelle côté serveur.
      </p>
    </div>
  );
}
