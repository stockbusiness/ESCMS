import { storage } from "../storage";
import { ValidationError } from "./helpers/ownership-guards";

interface CustomerImportRow {
  name: string;
  email?: string;
  phone?: string;
  address?: string;
  postalCode?: string;
  city?: string;
  country?: string;
}

interface OrderImportRow {
  externalOrderId: string;
  platform: string;
  customerName: string;
  customerEmail?: string;
  totalAmount: number;
  currency?: string;
  status?: string;
  orderDate?: string;
  items?: Array<{ productName: string; quantity: number; unitPrice: number }>;
}

export async function importCustomersUseCase(
  orgId: string | null | undefined,
  rows: CustomerImportRow[],
) {
  if (!orgId) {
    throw new ValidationError("組織に所属していません");
  }

  let imported = 0;
  let skipped = 0;
  const errors: string[] = [];

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    try {
      if (!row.name || row.name.trim() === "") {
        skipped++;
        continue;
      }
      await storage.findOrCreateCustomer(
        row.name,
        row.email || null,
        row.phone || null,
        row.address || null,
        row.postalCode || null,
        row.city || null,
        row.country || null,
        orgId,
      );
      imported++;
    } catch (err) {
      errors.push(`行${i + 1}: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  return { imported, skipped, errors };
}

export async function importOrdersUseCase(
  orgId: string | null | undefined,
  rows: OrderImportRow[],
) {
  if (!orgId) {
    throw new ValidationError("組織に所属していません");
  }

  let imported = 0;
  let skipped = 0;
  const errors: string[] = [];

  const allStores = await storage.getStores(orgId);

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    try {
      if (!row.externalOrderId || !row.platform || !row.customerName) {
        errors.push(`行${i + 1}: 注文ID、プラットフォーム、顧客名は必須です`);
        continue;
      }

      const existingOrders = await storage.getOrders({
        search: row.externalOrderId,
        limit: 1,
        organizationId: orgId,
      });
      const duplicate = existingOrders.data.find(
        (o) => o.externalOrderId === row.externalOrderId && o.platform === row.platform
      );
      if (duplicate) {
        skipped++;
        continue;
      }

      const customer = await storage.findOrCreateCustomer(
        row.customerName,
        row.customerEmail || null,
        null,
        undefined,
        undefined,
        undefined,
        undefined,
        orgId,
      );

      let storeId: string;
      const matchingStore = allStores.find((s) => s.platform === row.platform);
      if (matchingStore) {
        storeId = matchingStore.id;
      } else {
        const newStore = await storage.createStore({
          name: `${row.platform} (CSVインポート)`,
          platform: row.platform as any,
          isActive: true,
          organizationId: orgId,
        });
        allStores.push(newStore as any);
        storeId = newStore.id;
      }

      const order = await storage.createOrder({
        storeId,
        customerId: customer.id,
        externalOrderId: row.externalOrderId,
        platform: row.platform as any,
        status: (row.status as any) || "pending",
        customerName: row.customerName,
        customerEmail: row.customerEmail || null,
        totalAmount: String(row.totalAmount),
        currency: row.currency || "JPY",
        orderDate: row.orderDate ? new Date(row.orderDate) : new Date(),
      });

      if (row.items && row.items.length > 0) {
        await storage.createOrderItems(
          row.items.map((item) => ({
            orderId: order.id,
            productName: item.productName,
            quantity: item.quantity,
            unitPrice: String(item.unitPrice),
            totalPrice: String(item.quantity * item.unitPrice),
          }))
        );
      }

      imported++;
    } catch (err) {
      errors.push(`行${i + 1}: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  return { imported, skipped, errors };
}

const PLATFORM_LABELS: Record<string, string> = {
  amazon_jp: "Amazon JP",
  amazon_us: "Amazon US",
  shopify: "Shopify",
  wix: "WIX",
  rakuten: "楽天市場",
  yahoo_shopping: "Yahoo!ショッピング",
  base: "BASE",
  color_me: "カラーミーショップ",
  qoo10: "Qoo10",
  ebay: "eBay",
  etsy: "Etsy",
  makeshop: "MakeShop",
  au_pay: "au PAY マーケット",
  mercari_shops: "メルカリShops",
  stores_jp: "STORES",
  futureshop: "futureshop",
};

const STATUS_LABELS: Record<string, string> = {
  pending: "保留中",
  processing: "処理中",
  shipped: "発送済み",
  cancelled: "キャンセル",
};

function escapeCsvCell(cell: unknown): string {
  let str = String(cell == null ? "" : cell);
  if (str.length > 0 && (str[0] === "=" || str[0] === "+" || str[0] === "-" || str[0] === "@")) {
    str = "'" + str;
  }
  return `"${str.replace(/"/g, '""')}"`;
}

function buildCsv(headers: string[], rows: unknown[][]): string {
  return [
    headers.join(","),
    ...rows.map((row) => row.map(escapeCsvCell).join(",")),
  ].join("\n");
}

export async function exportOrdersCsv(
  orgId: string | null | undefined,
  filters: {
    platform?: string;
    search?: string;
    dateFrom?: string;
    dateTo?: string;
    minAmount?: number;
    maxAmount?: number;
    status?: string;
  },
  csvRowLimit: number,
) {
  const resolvedOrgId = orgId || undefined;
  const ordersResult = await storage.getOrders({
    ...filters,
    limit: 10000,
    organizationId: resolvedOrgId,
  });
  const ordersData = ordersResult.data;
  const shipmentsData = await storage.getShipments(resolvedOrgId);
  const shipmentsByOrderId = new Map(shipmentsData.map((s) => [s.orderId, s]));

  const headers = [
    "注文ID", "外部注文ID", "プラットフォーム", "ステータス",
    "顧客名", "顧客メール", "顧客電話", "配送先住所",
    "郵便番号", "市区町村", "国", "合計金額", "通貨", "注文日", "出荷済み",
  ];

  let exportOrders = ordersData;
  if (csvRowLimit !== -1) {
    exportOrders = ordersData.slice(0, csvRowLimit);
  }

  const rows = exportOrders.map((order) => [
    order.id,
    order.externalOrderId,
    PLATFORM_LABELS[order.platform] || order.platform,
    STATUS_LABELS[order.status] || order.status,
    order.customerName,
    order.customerEmail || "",
    order.customerPhone || "",
    order.shippingAddress || "",
    order.shippingPostalCode || "",
    order.shippingCity || "",
    order.shippingCountry || "",
    order.totalAmount,
    order.currency,
    new Date(order.orderDate).toISOString().split("T")[0],
    shipmentsByOrderId.has(order.id) ? "はい" : "いいえ",
  ]);

  return buildCsv(headers, rows);
}

export async function exportCustomersCsv(
  orgId: string | null | undefined,
  csvRowLimit: number,
) {
  const customersResult = await storage.getCustomers({ limit: 10000, organizationId: orgId || undefined });
  const customersData = customersResult.data;

  const headers = [
    "顧客ID", "氏名", "メールアドレス", "電話番号",
    "住所", "郵便番号", "市区町村", "国",
    "注文回数", "累計購入金額", "累計利益", "平均注文額",
    "LTV", "初回注文日", "最終注文日", "備考",
  ];

  let exportCustomers = customersData;
  if (csvRowLimit !== -1) {
    exportCustomers = customersData.slice(0, csvRowLimit);
  }

  const rows = exportCustomers.map((c) => [
    c.id, c.canonicalName, c.email || "", c.phone || "",
    c.address || "", c.postalCode || "", c.city || "", c.country || "",
    c.totalOrders, c.totalSpent, c.totalProfit || "0", c.avgOrderValue || "0",
    c.ltv || "0",
    c.firstOrderDate ? new Date(c.firstOrderDate).toISOString().split("T")[0] : "",
    c.lastOrderDate ? new Date(c.lastOrderDate).toISOString().split("T")[0] : "",
    c.note || "",
  ]);

  return buildCsv(headers, rows);
}

export async function exportShipmentsCsv(
  orgId: string | null | undefined,
) {
  const shipments = await storage.getShipments(orgId || undefined);

  const headers = [
    "出荷ID", "注文ID", "外部注文ID", "運送業者",
    "追跡番号", "出荷日", "外部連携済み", "顧客名", "プラットフォーム",
  ];

  const rows = shipments.map((shipment) => [
    shipment.id,
    shipment.orderId,
    shipment.order?.externalOrderId || "",
    shipment.carrier,
    shipment.trackingNumber,
    new Date(shipment.shippedAt).toISOString().split("T")[0],
    shipment.syncedToExternal ? "はい" : "いいえ",
    shipment.order?.customerName || "",
    shipment.order ? (PLATFORM_LABELS[shipment.order.platform] || shipment.order.platform) : "",
  ]);

  return buildCsv(headers, rows);
}
