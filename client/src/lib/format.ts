import { format } from "date-fns";
import { ja } from "date-fns/locale";

export function formatJapaneseDate(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return format(d, "yyyy年MM月dd日 HH:mm", { locale: ja });
}

export function formatShortDate(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return format(d, "MM/dd HH:mm", { locale: ja });
}

export function formatCurrency(amount: number | string, currency: string = "JPY"): string {
  const num = typeof amount === "string" ? parseFloat(amount) : amount;
  
  if (currency === "JPY") {
    return `¥${num.toLocaleString("ja-JP")}`;
  }
  
  if (currency === "USD") {
    return `$${num.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }
  
  return `${currency} ${num.toLocaleString()}`;
}

export function getPlatformLabel(platform: string): string {
  const labels: Record<string, string> = {
    amazon_jp: "Amazon JP",
    amazon_us: "Amazon US",
    shopify: "Shopify",
  };
  return labels[platform] || platform;
}

export function getStatusLabel(status: string): string {
  const labels: Record<string, string> = {
    pending: "未処理",
    processing: "処理中",
    shipped: "出荷済み",
    cancelled: "キャンセル",
  };
  return labels[status] || status;
}

export function getCarrierLabel(carrier: string): string {
  const labels: Record<string, string> = {
    yamato: "ヤマト運輸",
    sagawa: "佐川急便",
    japan_post: "日本郵便",
    fedex: "FedEx",
    ups: "UPS",
    dhl: "DHL",
    other: "その他",
  };
  return labels[carrier] || carrier;
}
