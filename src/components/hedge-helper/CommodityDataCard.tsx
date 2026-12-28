import { CommodityExtractionData } from "@/types/chat";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ArrowDownRight, ArrowUpRight, Calendar, Package, TrendingDown, TrendingUp, Target, Shield } from "lucide-react";

interface CommodityDataCardProps {
  data: CommodityExtractionData;
}

export function CommodityDataCard({ data }: CommodityDataCardProps) {
  const formatQuantity = (quantity: number | null) => {
    if (quantity === null) return "—";
    if (quantity >= 1000000) return `${(quantity / 1000000).toFixed(2)}M`;
    if (quantity >= 1000) return `${(quantity / 1000).toFixed(0)}K`;
    return quantity.toLocaleString();
  };

  const formatMaturity = (maturity: string | number | null) => {
    if (maturity === null) return "—";
    const num = typeof maturity === "number" ? maturity : parseFloat(maturity);
    if (Number.isNaN(num)) return String(maturity);
    if (num < 1) {
      const months = Math.round(num * 12);
      return `${months} mois`;
    }
    return `${num.toFixed(2)} an${num > 1 ? "s" : ""}`;
  };

  const hedgeLabel = data.hedgeDirection === "upside"
    ? "Protection contre une hausse des prix"
    : "Protection contre une baisse des prix";

  return (
    <Card className="mt-4 bg-gradient-to-br from-primary/5 to-primary/10 border-primary/20">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Package className="h-5 w-5 text-primary" />
          Récapitulatif de la stratégie commodities
        </CardTitle>
      </CardHeader>
      <CardContent className="grid gap-4">
        <div className="flex items-center gap-3">
          <div className={`p-2 rounded-lg ${data.exposure === "buy" ? "bg-green-500/10" : "bg-red-500/10"}`}>
            {data.exposure === "buy" ? (
              <ArrowDownRight className="h-5 w-5 text-green-500" />
            ) : (
              <ArrowUpRight className="h-5 w-5 text-red-500" />
            )}
          </div>
          <div>
            <p className="text-sm text-muted-foreground">
              {data.exposure === "buy" ? "Besoin d'acheter" : "Besoin de vendre"}
            </p>
            <p className="text-xl font-bold">
              {formatQuantity(data.quantity)} {data.unit || ""} {data.commodity || ""}
            </p>
          </div>
          <Badge variant="outline" className="ml-auto">
            {data.commodity || "—"}
          </Badge>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="flex items-center gap-2 p-3 rounded-lg bg-muted/50">
            <Calendar className="h-4 w-4 text-muted-foreground" />
            <div>
              <p className="text-xs text-muted-foreground">Maturité</p>
              <p className="font-medium">{formatMaturity(data.maturity)}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 p-3 rounded-lg bg-muted/50">
            <Package className="h-4 w-4 text-muted-foreground" />
            <div>
              <p className="text-xs text-muted-foreground">Prix actuel</p>
              <p className="font-medium">
                {data.currentPrice !== null ? data.currentPrice.toLocaleString(undefined, { maximumFractionDigits: 4 }) : "—"}
              </p>
            </div>
          </div>

          {data.barrier !== null && (
            <div className="flex items-center gap-2 p-3 rounded-lg bg-muted/50">
              <Target className="h-4 w-4 text-muted-foreground" />
              <div>
                <p className="text-xs text-muted-foreground">Niveau de protection</p>
                <p className="font-medium">{data.barrier.toLocaleString(undefined, { maximumFractionDigits: 4 })}</p>
              </div>
            </div>
          )}

          {data.hedgeDirection !== null && (
            <div className={`flex items-center gap-2 p-3 rounded-lg col-span-2 ${
              data.hedgeDirection === "upside" ? "bg-green-500/10 border border-green-500/30" : "bg-red-500/10 border border-red-500/30"
            }`}>
              <Shield className={`h-5 w-5 ${data.hedgeDirection === "upside" ? "text-green-500" : "text-red-500"}`} />
              <div className="flex-1">
                <p className="text-xs text-muted-foreground">Direction de couverture</p>
                <div className="flex items-center gap-2">
                  {data.hedgeDirection === "upside" ? (
                    <TrendingUp className="h-4 w-4 text-green-500" />
                  ) : (
                    <TrendingDown className="h-4 w-4 text-red-500" />
                  )}
                  <p className="font-medium">{hedgeLabel}</p>
                </div>
              </div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
