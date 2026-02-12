import { Badge } from "@/components/ui/badge";
import type { OrderStatus, SyncStatus, PlatformType } from "@shared/schema";

const orderStatusConfig: Record<OrderStatus, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  pending: { label: "未処理", variant: "secondary" },
  processing: { label: "処理中", variant: "default" },
  shipped: { label: "出荷済み", variant: "outline" },
  cancelled: { label: "キャンセル", variant: "destructive" },
};

const syncStatusConfig: Record<SyncStatus, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  success: { label: "成功", variant: "outline" },
  error: { label: "失敗", variant: "destructive" },
  pending: { label: "処理中", variant: "secondary" },
  partial: { label: "一部成功", variant: "default" },
};

const platformConfig: Record<PlatformType, { label: string; color: string }> = {
  amazon_jp: { label: "Amazon JP", color: "bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400" },
  amazon_us: { label: "Amazon US", color: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400" },
  shopify: { label: "Shopify", color: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400" },
  wix: { label: "WIX", color: "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400" },
  rakuten: { label: "楽天市場", color: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400" },
  yahoo_shopping: { label: "Yahoo!ショッピング", color: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400" },
  au_pay: { label: "au PAY マーケット", color: "bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400" },
  mercari_shops: { label: "メルカリShops", color: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400" },
  base: { label: "BASE", color: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400" },
  stores_jp: { label: "STORES", color: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400" },
  color_me: { label: "カラーミーショップ", color: "bg-pink-100 text-pink-800 dark:bg-pink-900/30 dark:text-pink-400" },
  makeshop: { label: "MakeShop", color: "bg-indigo-100 text-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-400" },
  futureshop: { label: "futureshop", color: "bg-cyan-100 text-cyan-800 dark:bg-cyan-900/30 dark:text-cyan-400" },
  qoo10: { label: "Qoo10", color: "bg-rose-100 text-rose-800 dark:bg-rose-900/30 dark:text-rose-400" },
  ebay: { label: "eBay", color: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400" },
  etsy: { label: "Etsy", color: "bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400" },
};

interface StatusBadgeProps {
  status: OrderStatus;
}

export function StatusBadge({ status }: StatusBadgeProps) {
  const config = orderStatusConfig[status];
  return (
    <Badge variant={config.variant} className="text-xs font-medium" data-testid={`badge-status-${status}`}>
      {config.label}
    </Badge>
  );
}

interface SyncStatusBadgeProps {
  status: SyncStatus;
}

export function SyncStatusBadge({ status }: SyncStatusBadgeProps) {
  const config = syncStatusConfig[status];
  return (
    <Badge variant={config.variant} className="text-xs font-medium" data-testid={`badge-sync-${status}`}>
      {config.label}
    </Badge>
  );
}

interface PlatformBadgeProps {
  platform: PlatformType;
}

export function PlatformBadge({ platform }: PlatformBadgeProps) {
  const config = platformConfig[platform];
  return (
    <Badge className={`text-xs font-medium no-default-hover-elevate no-default-active-elevate ${config.color}`} data-testid={`badge-platform-${platform}`}>
      {config.label}
    </Badge>
  );
}
