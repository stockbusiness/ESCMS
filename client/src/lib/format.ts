import { format } from "date-fns";
import { ja } from "date-fns/locale";

export function formatJapaneseDate(date: Date | string, timezone?: string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  if (timezone) {
    return d.toLocaleString("ja-JP", {
      year: "numeric", month: "long", day: "numeric",
      hour: "2-digit", minute: "2-digit",
      timeZone: timezone,
    });
  }
  return format(d, "yyyy年MM月dd日 HH:mm", { locale: ja });
}

export function formatShortDate(date: Date | string, timezone?: string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  if (timezone) {
    return d.toLocaleString("ja-JP", {
      month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit",
      timeZone: timezone,
    });
  }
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
    wix: "WIX",
    rakuten: "楽天市場",
    yahoo_shopping: "Yahoo!ショッピング",
    au_pay: "au PAY マーケット",
    mercari_shops: "メルカリShops",
    base: "BASE",
    stores_jp: "STORES",
    color_me: "カラーミーショップ",
    makeshop: "MakeShop",
    futureshop: "futureshop",
    qoo10: "Qoo10",
    ebay: "eBay",
    etsy: "Etsy",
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

export function getTrackingUrl(carrier: string, trackingNumber: string): string | null {
  const urlTemplates: Record<string, string> = {
    yamato: `https://toi.kuronekoyamato.co.jp/cgi-bin/tneko?number01=${trackingNumber}`,
    sagawa: `https://k2k.sagawa-exp.co.jp/p/web/okurijosearch.do?okurijoNo=${trackingNumber}`,
    japan_post: `https://trackings.post.japanpost.jp/services/srv/search/?requestNo1=${trackingNumber}`,
    fedex: `https://www.fedex.com/fedextrack/?trknbr=${trackingNumber}`,
    ups: `https://www.ups.com/track?tracknum=${trackingNumber}`,
    dhl: `https://www.dhl.com/jp-ja/home/tracking.html?tracking-id=${trackingNumber}`,
  };
  return urlTemplates[carrier] || null;
}
