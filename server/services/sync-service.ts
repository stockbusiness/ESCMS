import { storage } from "../storage";
import { decryptToken } from "../encryption";
import { createAmazonClient, AmazonSpApiClient } from "./amazon-sp-api";
import { createShopifyClient, ShopifyApiClient } from "./shopify-api";
import { createWixClient, mapWixOrderToInternal } from "./wix-api";
import { onOrderCreated } from "./automation-engine";
import type { StoreWithConnection, InsertOrder, InsertOrderItem, PlatformType } from "@shared/schema";

async function linkOrderToCustomer(
  orderId: string,
  customerName: string,
  customerEmail: string | null,
  customerPhone: string | null,
  shippingAddress?: string | null,
  shippingPostalCode?: string | null,
  shippingCity?: string | null,
  shippingCountry?: string | null,
): Promise<void> {
  try {
    const customer = await storage.findOrCreateCustomer(
      customerName,
      customerEmail,
      customerPhone,
      shippingAddress,
      shippingPostalCode,
      shippingCity,
      shippingCountry,
    );
    await storage.updateOrder(orderId, { customerId: customer.id });
    await storage.recalcCustomerStats(customer.id);
  } catch (error) {
    console.error(`Failed to link order ${orderId} to customer:`, error);
  }
}

interface SyncResult {
  success: boolean;
  ordersCount: number;
  newOrdersCount: number;
  errors: string[];
}

export const comingSoonPlatformNames: Record<string, string> = {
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

export async function syncStoreOrders(store: StoreWithConnection): Promise<SyncResult> {
  const comingSoonName = comingSoonPlatformNames[store.platform];
  if (comingSoonName) {
    return {
      success: false,
      ordersCount: 0,
      newOrdersCount: 0,
      errors: [`${comingSoonName}のAPI連携は現在準備中です。今後のアップデートで対応予定です。`],
    };
  }

  const credentials = store.connection?.additionalData as Record<string, string> | null;
  
  if (!credentials || Object.keys(credentials).length === 0) {
    return {
      success: false,
      ordersCount: 0,
      newOrdersCount: 0,
      errors: ["認証情報が設定されていません。店舗設定からAPI認証情報を入力してください。"],
    };
  }
  
  if (!hasValidCredentials(store.platform as PlatformType, credentials)) {
    return {
      success: false,
      ordersCount: 0,
      newOrdersCount: 0,
      errors: ["認証情報が不完全です。必要なすべての項目を入力してください。"],
    };
  }

  const decryptedCreds = decryptCredentials(credentials);

  try {
    if (store.platform === "amazon_jp" || store.platform === "amazon_us") {
      return await syncAmazonOrders(store, decryptedCreds);
    } else if (store.platform === "shopify") {
      return await syncShopifyOrders(store, decryptedCreds);
    } else if (store.platform === "wix") {
      return await syncWixOrders(store, decryptedCreds);
    }
    
    return { success: false, ordersCount: 0, newOrdersCount: 0, errors: ["Unknown platform"] };
  } catch (error) {
    console.error("Sync failed:", error);
    return {
      success: false,
      ordersCount: 0,
      newOrdersCount: 0,
      errors: [error instanceof Error ? error.message : String(error)],
    };
  }
}

function hasValidCredentials(platform: PlatformType, credentials: Record<string, string>): boolean {
  if (platform === "amazon_jp" || platform === "amazon_us") {
    return !!(
      credentials.clientId &&
      credentials.clientSecret &&
      credentials.refreshToken &&
      credentials.awsAccessKeyId &&
      credentials.awsSecretAccessKey &&
      credentials.sellerId
    );
  } else if (platform === "shopify") {
    return !!(credentials.shopDomain && credentials.clientId && credentials.clientSecret);
  } else if (platform === "wix") {
    return !!(credentials.siteId && credentials.accessToken);
  }
  return false;
}

function decryptCredentials(credentials: Record<string, string>): Record<string, string> {
  const sensitiveFields = ["clientSecret", "refreshToken", "awsSecretAccessKey", "accessToken"];
  const decrypted: Record<string, string> = {};
  
  for (const [key, value] of Object.entries(credentials)) {
    if (sensitiveFields.includes(key) && value) {
      decrypted[key] = decryptToken(value) || value;
    } else {
      decrypted[key] = value;
    }
  }
  
  return decrypted;
}

async function syncAmazonOrders(
  store: StoreWithConnection,
  credentials: Record<string, string>
): Promise<SyncResult> {
  const client = createAmazonClient(store.platform as "amazon_jp" | "amazon_us", {
    clientId: credentials.clientId,
    clientSecret: credentials.clientSecret,
    refreshToken: credentials.refreshToken,
    awsAccessKeyId: credentials.awsAccessKeyId,
    awsSecretAccessKey: credentials.awsSecretAccessKey,
    sellerId: credentials.sellerId,
  });

  // Get orders from the last 7 days
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

  let allOrders: any[] = [];
  let nextToken: string | undefined;
  
  do {
    const result = await client.getOrders({
      createdAfter: sevenDaysAgo,
      orderStatuses: ["Unshipped", "PartiallyShipped", "Shipped"],
      maxResultsPerPage: 50,
      nextToken,
    });
    
    allOrders = allOrders.concat(result.orders);
    nextToken = result.nextToken;
  } while (nextToken);

  let newOrdersCount = 0;
  const errors: string[] = [];

  for (const amazonOrder of allOrders) {
    try {
      // Check if order already exists
      const existingOrders = await storage.getOrders({ search: amazonOrder.AmazonOrderId });
      if (existingOrders.some(o => o.externalOrderId === amazonOrder.AmazonOrderId)) {
        continue;
      }

      // Get order items
      const orderItems = await client.getOrderItems(amazonOrder.AmazonOrderId);

      // Map Amazon order status to our status
      const statusMap: Record<string, "pending" | "processing" | "shipped" | "cancelled"> = {
        Unshipped: "pending",
        PartiallyShipped: "processing",
        Shipped: "shipped",
        Canceled: "cancelled",
      };

      const order = await storage.createOrder({
        storeId: store.id,
        externalOrderId: amazonOrder.AmazonOrderId,
        platform: store.platform as PlatformType,
        status: statusMap[amazonOrder.OrderStatus] || "pending",
        customerName: amazonOrder.ShippingAddress?.Name || amazonOrder.BuyerInfo?.BuyerName || "Unknown",
        customerEmail: amazonOrder.BuyerInfo?.BuyerEmail || null,
        customerPhone: amazonOrder.ShippingAddress?.Phone || null,
        shippingAddress: amazonOrder.ShippingAddress?.AddressLine1 || null,
        shippingPostalCode: amazonOrder.ShippingAddress?.PostalCode || null,
        shippingCity: amazonOrder.ShippingAddress?.City || null,
        shippingCountry: amazonOrder.ShippingAddress?.CountryCode || null,
        totalAmount: amazonOrder.OrderTotal?.Amount || "0",
        currency: amazonOrder.OrderTotal?.CurrencyCode || "JPY",
        orderDate: new Date(amazonOrder.PurchaseDate),
      });

      // Create order items
      const items: InsertOrderItem[] = orderItems.map(item => ({
        orderId: order.id,
        productName: item.Title,
        sku: item.SellerSKU || item.ASIN,
        quantity: item.QuantityOrdered,
        unitPrice: item.ItemPrice?.Amount || "0",
        totalPrice: String(parseFloat(item.ItemPrice?.Amount || "0") * item.QuantityOrdered),
      }));

      if (items.length > 0) {
        await storage.createOrderItems(items);
      }

      await linkOrderToCustomer(
        order.id,
        amazonOrder.ShippingAddress?.Name || amazonOrder.BuyerInfo?.BuyerName || "Unknown",
        amazonOrder.BuyerInfo?.BuyerEmail || null,
        amazonOrder.ShippingAddress?.Phone || null,
        amazonOrder.ShippingAddress?.AddressLine1 || null,
        amazonOrder.ShippingAddress?.PostalCode || null,
        amazonOrder.ShippingAddress?.City || null,
        amazonOrder.ShippingAddress?.CountryCode || null,
      );

      onOrderCreated(order).catch(err => console.error(`[Automation] Error for order ${order.id}:`, err));

      newOrdersCount++;
    } catch (error) {
      errors.push(`Order ${amazonOrder.AmazonOrderId}: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  return {
    success: errors.length === 0,
    ordersCount: allOrders.length,
    newOrdersCount,
    errors,
  };
}

async function syncShopifyOrders(
  store: StoreWithConnection,
  credentials: Record<string, string>
): Promise<SyncResult> {
  const client = createShopifyClient({
    shopDomain: credentials.shopDomain,
    clientId: credentials.clientId,
    clientSecret: credentials.clientSecret,
  });

  // Get orders from the last 7 days
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

  const shopifyOrders = await client.getOrders({
    createdAtMin: sevenDaysAgo,
    status: "any",
    limit: 250,
  });

  let newOrdersCount = 0;
  const errors: string[] = [];

  for (const shopifyOrder of shopifyOrders) {
    try {
      // Check if order already exists
      const existingOrders = await storage.getOrders({ search: shopifyOrder.name });
      if (existingOrders.some(o => o.externalOrderId === shopifyOrder.name)) {
        continue;
      }

      // Map Shopify fulfillment status to our status
      let status: "pending" | "processing" | "shipped" | "cancelled" = "pending";
      if (shopifyOrder.fulfillment_status === "fulfilled") {
        status = "shipped";
      } else if (shopifyOrder.fulfillment_status === "partial") {
        status = "processing";
      } else if (shopifyOrder.financial_status === "refunded" || shopifyOrder.financial_status === "voided") {
        status = "cancelled";
      }

      const customerName = shopifyOrder.customer
        ? `${shopifyOrder.customer.first_name} ${shopifyOrder.customer.last_name}`.trim()
        : shopifyOrder.shipping_address?.name || "Unknown";

      const order = await storage.createOrder({
        storeId: store.id,
        externalOrderId: shopifyOrder.name,
        platform: "shopify",
        status,
        customerName,
        customerEmail: shopifyOrder.customer?.email || null,
        customerPhone: shopifyOrder.customer?.phone || null,
        shippingAddress: shopifyOrder.shipping_address?.address1 || null,
        shippingPostalCode: shopifyOrder.shipping_address?.zip || null,
        shippingCity: shopifyOrder.shipping_address?.city || null,
        shippingCountry: shopifyOrder.shipping_address?.country_code || null,
        totalAmount: shopifyOrder.total_price,
        currency: shopifyOrder.currency,
        orderDate: new Date(shopifyOrder.created_at),
      });

      // Create order items
      const items: InsertOrderItem[] = shopifyOrder.line_items.map(item => ({
        orderId: order.id,
        productName: item.title,
        sku: item.sku || `SHOPIFY-${item.product_id}`,
        quantity: item.quantity,
        unitPrice: item.price,
        totalPrice: String(parseFloat(item.price) * item.quantity),
      }));

      if (items.length > 0) {
        await storage.createOrderItems(items);
      }

      await linkOrderToCustomer(
        order.id,
        customerName,
        shopifyOrder.customer?.email || null,
        shopifyOrder.customer?.phone || null,
        shopifyOrder.shipping_address?.address1 || null,
        shopifyOrder.shipping_address?.zip || null,
        shopifyOrder.shipping_address?.city || null,
        shopifyOrder.shipping_address?.country_code || null,
      );

      onOrderCreated(order).catch(err => console.error(`[Automation] Error for order ${order.id}:`, err));

      newOrdersCount++;
    } catch (error) {
      errors.push(`Order ${shopifyOrder.name}: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  return {
    success: errors.length === 0,
    ordersCount: shopifyOrders.length,
    newOrdersCount,
    errors,
  };
}

async function syncWixOrders(
  store: StoreWithConnection,
  credentials: Record<string, string>
): Promise<SyncResult> {
  const client = createWixClient({
    siteId: credentials.siteId,
    accessToken: credentials.accessToken,
  });

  // Get orders from the last 7 days
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

  const wixOrders = await client.getOrders({
    limit: 50,
    createdAfter: sevenDaysAgo,
  });

  let newOrdersCount = 0;
  const errors: string[] = [];

  for (const wixOrder of wixOrders) {
    try {
      // Log raw WIX order data for debugging
      console.log(`WIX Order ${wixOrder.id} raw data:`, JSON.stringify({
        buyerInfo: wixOrder.buyerInfo,
        recipientInfo: (wixOrder as any).recipientInfo,
        shippingInfo: wixOrder.shippingInfo,
        billingInfo: (wixOrder as any).billingInfo,
      }, null, 2));

      // Map WIX order to internal format
      const mapped = mapWixOrderToInternal(wixOrder, store.id);

      // Check if order already exists
      const existingOrders = await storage.getOrders({ search: wixOrder.id });
      const existingOrder = existingOrders.find(o => o.externalOrderId === wixOrder.id);
      
      if (existingOrder) {
        await storage.updateOrder(existingOrder.id, {
          customerName: mapped.order.customerName,
          customerEmail: mapped.order.customerEmail,
          customerPhone: mapped.order.customerPhone,
          shippingAddress: mapped.order.shippingAddress,
          shippingPostalCode: mapped.order.shippingPostalCode,
          shippingCity: mapped.order.shippingCity,
          shippingCountry: mapped.order.shippingCountry,
          status: mapped.order.status,
        });
        if (!existingOrder.customerId) {
          await linkOrderToCustomer(
            existingOrder.id,
            mapped.order.customerName,
            mapped.order.customerEmail || null,
            mapped.order.customerPhone || null,
            mapped.order.shippingAddress || null,
            mapped.order.shippingPostalCode || null,
            mapped.order.shippingCity || null,
            mapped.order.shippingCountry || null,
          );
        }
        continue;
      }

      const order = await storage.createOrder(mapped.order);

      // Create order items
      const items: InsertOrderItem[] = mapped.items.map(item => ({
        orderId: order.id,
        ...item,
      }));

      if (items.length > 0) {
        await storage.createOrderItems(items);
      }

      await linkOrderToCustomer(
        order.id,
        mapped.order.customerName,
        mapped.order.customerEmail || null,
        mapped.order.customerPhone || null,
        mapped.order.shippingAddress || null,
        mapped.order.shippingPostalCode || null,
        mapped.order.shippingCity || null,
        mapped.order.shippingCountry || null,
      );

      onOrderCreated(order).catch(err => console.error(`[Automation] Error for order ${order.id}:`, err));

      newOrdersCount++;
    } catch (error) {
      errors.push(`Order ${wixOrder.id}: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  return {
    success: errors.length === 0,
    ordersCount: wixOrders.length,
    newOrdersCount,
    errors,
  };
}

