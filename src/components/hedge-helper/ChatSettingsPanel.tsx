import { Settings, Database, Zap, MessageSquare, LayoutGrid, Code, Key, Save, TrendingUp, Wheat } from "lucide-react";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ChatSettings, ResponseStyle, DisplayMode, ChatProvider, AssetClass } from "@/types/chat";
import { HedgeAssistantApiKeysForm } from "./HedgeAssistantApiKeysForm";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";

interface ChatSettingsPanelProps {
  settings: ChatSettings;
  onSettingsChange: (settings: ChatSettings) => void;
  onSave?: () => void;
}

const RESPONSE_STYLES: { value: ResponseStyle; label: string; description: string }[] = [
  { value: "concise", label: "Concis", description: "Réponses brèves et directes" },
  { value: "detailed", label: "Détaillé", description: "Explications complètes" },
  { value: "technical", label: "Technique", description: "Jargon financier avancé" },
];

const DISPLAY_MODES: { value: DisplayMode; label: string; description: string; icon: typeof LayoutGrid }[] = [
  { value: "card", label: "Carte visuelle", description: "Affichage graphique structuré", icon: LayoutGrid },
  { value: "json", label: "JSON", description: "Format brut pour développeurs", icon: Code },
];

const ASSET_CLASSES: { value: AssetClass; label: string; description: string; icon: typeof TrendingUp }[] = [
  { value: "forex", label: "Forex", description: "Devises et change", icon: TrendingUp },
  { value: "commodities", label: "Commodities", description: "Matières premières", icon: Wheat },
];

export function ChatSettingsPanel({ settings, onSettingsChange, onSave }: ChatSettingsPanelProps) {
  const updateSetting = <K extends keyof ChatSettings>(key: K, value: ChatSettings[K]) => {
    onSettingsChange({ ...settings, [key]: value });
  };

  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2">
          <Settings className="h-4 w-4" />
          Configuration
        </Button>
      </SheetTrigger>
      <SheetContent className="w-[400px] sm:w-[540px] overflow-y-auto">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2">
            <Settings className="h-5 w-5 text-primary" />
            Configuration de l'Assistant
          </SheetTitle>
          <SheetDescription>
            Personnalisez le comportement de Hedge Assistant. Choisissez Gemini ou Grok. Les clés API sont lues depuis les secrets Supabase.
          </SheetDescription>
          {onSave && (
            <Button onClick={onSave} className="mt-2 gap-2" size="sm">
              <Save className="h-4 w-4" />
              Enregistrer
            </Button>
          )}
        </SheetHeader>

        <Tabs defaultValue="assistant" className="mt-6">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="assistant" className="gap-2">
              <MessageSquare className="h-4 w-4" />
              Assistant
            </TabsTrigger>
            <TabsTrigger value="api" className="gap-2">
              <Key className="h-4 w-4" />
              API
            </TabsTrigger>
          </TabsList>

          <TabsContent value="assistant" className="space-y-6 mt-6">
          <div className="space-y-3">
            <Label className="text-sm font-medium">Classe d'actifs</Label>
            <RadioGroup
              value={settings.assetClass}
              onValueChange={(value) => updateSetting("assetClass", value as AssetClass)}
              className="grid grid-cols-2 gap-2"
            >
              {ASSET_CLASSES.map((asset) => (
                <div
                  key={asset.value}
                  className={`flex items-center space-x-3 rounded-lg border p-3 hover:bg-secondary/50 transition-colors ${
                    settings.assetClass === asset.value ? "border-primary bg-primary/5" : "border-border"
                  }`}
                >
                  <RadioGroupItem value={asset.value} id={`asset-${asset.value}`} />
                  <div className="flex-1">
                    <Label htmlFor={`asset-${asset.value}`} className="font-medium cursor-pointer flex items-center gap-2">
                      <asset.icon className="h-4 w-4" />
                      {asset.label}
                    </Label>
                    <p className="text-xs text-muted-foreground">{asset.description}</p>
                  </div>
                </div>
              ))}
            </RadioGroup>
          </div>

          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <MessageSquare className="h-4 w-4 text-primary" />
              <Label className="text-sm font-medium">Style de réponse</Label>
            </div>
            <RadioGroup
              value={settings.responseStyle}
              onValueChange={(value) => updateSetting("responseStyle", value as ResponseStyle)}
              className="grid gap-2"
            >
              {RESPONSE_STYLES.map((style) => (
                <div
                  key={style.value}
                  className="flex items-center space-x-3 rounded-lg border border-border p-3 hover:bg-secondary/50 transition-colors"
                >
                  <RadioGroupItem value={style.value} id={style.value} />
                  <div className="flex-1">
                    <Label htmlFor={style.value} className="font-medium cursor-pointer">
                      {style.label}
                    </Label>
                    <p className="text-xs text-muted-foreground">{style.description}</p>
                  </div>
                </div>
              ))}
            </RadioGroup>
          </div>

          <div className="space-y-4">
            <Label className="text-sm font-medium">Fonctionnalités</Label>

            <div className="flex items-center justify-between rounded-lg border border-border p-4">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-green-500/20">
                  <Database className="h-4 w-4 text-green-600 dark:text-green-400" />
                </div>
                <div>
                  <Label htmlFor="market-data" className="font-medium cursor-pointer">
                    Accès Market Data
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    Utiliser les taux FX et les prix commodities
                  </p>
                </div>
              </div>
              <Switch
                id="market-data"
                checked={settings.enableMarketData}
                onCheckedChange={(checked) => updateSetting("enableMarketData", checked)}
              />
            </div>

            <div className="flex items-center justify-between rounded-lg border border-border p-4">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/20">
                  <Zap className="h-4 w-4 text-primary" />
                </div>
                <div>
                  <Label htmlFor="function-calls" className="font-medium cursor-pointer">
                    Appels de fonctions
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    Calculer des prix, analyser des positions
                  </p>
                </div>
              </div>
              <Switch
                id="function-calls"
                checked={settings.enableFunctionCalls}
                onCheckedChange={(checked) => updateSetting("enableFunctionCalls", checked)}
              />
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <LayoutGrid className="h-4 w-4 text-primary" />
              <Label className="text-sm font-medium">Affichage des données extraites</Label>
            </div>
            <RadioGroup
              value={settings.displayMode}
              onValueChange={(value) => updateSetting("displayMode", value as DisplayMode)}
              className="grid grid-cols-2 gap-2"
            >
              {DISPLAY_MODES.map((mode) => (
                <div
                  key={mode.value}
                  className="flex items-center space-x-3 rounded-lg border border-border p-3 hover:bg-secondary/50 transition-colors"
                >
                  <RadioGroupItem value={mode.value} id={`display-${mode.value}`} />
                  <div className="flex-1">
                    <Label htmlFor={`display-${mode.value}`} className="font-medium cursor-pointer flex items-center gap-2">
                      <mode.icon className="h-4 w-4" />
                      {mode.label}
                    </Label>
                    <p className="text-xs text-muted-foreground">{mode.description}</p>
                  </div>
                </div>
              ))}
            </RadioGroup>
          </div>

          <div className="space-y-3">
            <Label htmlFor="custom-instructions" className="text-sm font-medium">
              Instructions personnalisées
            </Label>
            <Textarea
              id="custom-instructions"
              placeholder="Ex: Réponds toujours en anglais, utilise des exemples concrets..."
              value={settings.customInstructions}
              onChange={(e) => updateSetting("customInstructions", e.target.value)}
              className="min-h-[100px] resize-none"
            />
            <p className="text-xs text-muted-foreground">
              Ces instructions seront ajoutées au prompt système de l'assistant
            </p>
          </div>
          </TabsContent>

          <TabsContent value="api" className="space-y-4 mt-6">
            <HedgeAssistantApiKeysForm
              provider={settings.provider}
              onProviderChange={(provider: ChatProvider) => updateSetting("provider", provider)}
            />
          </TabsContent>
        </Tabs>
      </SheetContent>
    </Sheet>
  );
}
