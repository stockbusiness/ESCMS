import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Mail } from "lucide-react";
import type { PlanType } from "@shared/schema";

interface UpsellDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  triggerType: "csv_limit" | "csv_row_limit" | "sku_limit" | "mall_limit" | "history_limit" | "feature_lock";
  currentPlan?: PlanType;
  currentValue?: number;
  limitValue?: number;
  featureName?: string;
}

export function UpsellDialog({
  open,
  onOpenChange,
  featureName,
}: UpsellDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md" data-testid="upsell-dialog">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2" data-testid="text-upsell-title">
            <Mail className="h-5 w-5 text-muted-foreground" />
            有料機能のご案内
          </DialogTitle>
          <DialogDescription data-testid="text-upsell-description">
            {featureName
              ? `「${featureName}」は有料プランの機能です。`
              : "この機能は有料プランでご利用いただけます。"}
            <span className="block mt-2">
              ご利用をご希望の場合は、営業担当者までお問い合わせください。
            </span>
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            data-testid="button-upsell-close"
          >
            閉じる
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
