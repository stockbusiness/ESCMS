import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useAuth } from "@/hooks/use-auth";
import { useState, useEffect } from "react";
import { X, ArrowRight, Bell } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLocation } from "wouter";

interface UpsellOfferData {
  id: string;
  offerType: string;
  triggerType: string;
  message: string;
  ctaText: string | null;
  ctaUrl: string | null;
  score: string;
  abVariant: string | null;
}

export function UpsellNotification() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const [dismissed, setDismissed] = useState(false);
  const [shown, setShown] = useState(false);

  const sessionKey = "upsell_notification_shown";

  const alreadyShown = typeof window !== "undefined" && sessionStorage.getItem(sessionKey) === "true";

  const { data: offer } = useQuery<UpsellOfferData | null>({
    queryKey: ["/api/upsell/offers"],
    enabled: !!user && !alreadyShown && !dismissed,
    staleTime: 5 * 60 * 1000,
    queryFn: async () => {
      const res = await fetch("/api/upsell/offers", { credentials: "include" });
      if (!res.ok) return null;
      const data = await res.json();
      if (Array.isArray(data) && data.length > 0) return data[0];
      if (data.offer) return data.offer;
      return null;
    },
  });

  const reactMutation = useMutation({
    mutationFn: async ({ id, action }: { id: string; action: "click" | "dismiss" }) => {
      const res = await apiRequest("PATCH", `/api/upsell/offers/${id}/react`, { action });
      return res.json();
    },
  });

  useEffect(() => {
    if (offer && !shown && !alreadyShown) {
      setShown(true);
      sessionStorage.setItem(sessionKey, "true");
    }
  }, [offer, shown, alreadyShown]);

  if (!offer || dismissed || alreadyShown) return null;

  const handleCta = () => {
    reactMutation.mutate({ id: offer.id, action: "click" });
    setDismissed(true);
    if (offer.ctaUrl) {
      setLocation(offer.ctaUrl);
    }
  };

  const handleDismiss = () => {
    reactMutation.mutate({ id: offer.id, action: "dismiss" });
    setDismissed(true);
  };

  const categoryColors: Record<string, string> = {
    mall_limit_80pct: "border-blue-500/30 bg-blue-50 dark:bg-blue-950/30",
    order_growth_150pct: "border-green-500/30 bg-green-50 dark:bg-green-950/30",
    revenue_over_500k: "border-green-500/30 bg-green-50 dark:bg-green-950/30",
    mall_add_failure: "border-blue-500/30 bg-blue-50 dark:bg-blue-950/30",
    unprocessed_orders_72h: "border-orange-500/30 bg-orange-50 dark:bg-orange-950/30",
    error_weekly_5plus: "border-red-500/30 bg-red-50 dark:bg-red-950/30",
    login_frequency_drop: "border-yellow-500/30 bg-yellow-50 dark:bg-yellow-950/30",
    single_mall_dominance: "border-orange-500/30 bg-orange-50 dark:bg-orange-950/30",
    inventory_sync_daily: "border-purple-500/30 bg-purple-50 dark:bg-purple-950/30",
    report_view_weekly_3plus: "border-purple-500/30 bg-purple-50 dark:bg-purple-950/30",
    csv_export_frequent: "border-purple-500/30 bg-purple-50 dark:bg-purple-950/30",
  };

  const colorClass = categoryColors[offer.triggerType] || "border-border bg-card";

  return (
    <div
      className={`fixed bottom-4 right-4 z-50 max-w-sm w-full rounded-lg border shadow-lg p-4 animate-in slide-in-from-bottom-5 duration-300 ${colorClass}`}
      data-testid="upsell-notification"
    >
      <div className="flex items-start gap-3">
        <div className="flex-shrink-0 mt-0.5">
          <Bell className="h-5 w-5 text-muted-foreground" />
        </div>
        <div className="flex-1 min-w-0 space-y-2">
          <p className="text-sm font-medium text-foreground leading-snug" data-testid="upsell-notification-message">
            {offer.message}
          </p>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              onClick={handleCta}
              className="h-7 text-xs gap-1"
              data-testid="upsell-notification-cta"
            >
              {offer.ctaText || "詳しく見る"}
              <ArrowRight className="h-3 w-3" />
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={handleDismiss}
              className="h-7 text-xs text-muted-foreground"
              data-testid="upsell-notification-dismiss"
            >
              後で
            </Button>
          </div>
        </div>
        <button
          onClick={handleDismiss}
          className="flex-shrink-0 text-muted-foreground hover:text-foreground transition-colors"
          data-testid="upsell-notification-close"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
