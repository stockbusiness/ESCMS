import { storage } from "../storage";
import { decryptToken } from "../encryption";
import { createAmazonClient, AmazonSpApiClient } from "./amazon-sp-api";
import { createShopifyClient, ShopifyApiClient } from "./shopify-api";
import { createWixClient, mapWixOrderToInternal } from "./wix-api";
import { onOrderCreated } from "./automation-engine";
import type { StoreWithConnection, InsertOrder, InsertOrderItem, PlatformType } from "@shared/schema";
import { createRakutenClient, mapRakutenOrderToInternal } from "./rakuten-api";
import { createYahooShoppingClient, mapYahooShoppingOrderToInternal } from "./yahoo-shopping-api";
import { createBaseClient, mapBaseOrderToInternal } from "./base-api";
import { createColorMeClient, mapColorMeOrderToInternal } from "./colorme-api";
import { createQoo10Client, mapQoo10OrderToInternal } from "./qoo10-api";
import { createEbayClient, mapEbayOrderToInternal } from "./ebay-api";
import { createEtsyClient, mapEtsyOrderToInternal } from "./etsy-api";
import { createMakeShopClient, mapMakeShopOrderToInternal } from "./makeshop-api";
import { createAuPayClient, mapAuPayOrderToInternal } from "./aupay-api";
import { createMercariClient, mapMercariOrderToInternal } from "./mercari-api";
import { createStoresClient, mapStoresOrderToInternal } from "./stores-api";
import { createFutureshopClient, mapFutureshopOrderToInternal } from "./futureshop-api";
import type { PlatformProduct, PlatformCustomer, PlatformInventoryItem, PlatformShipment, PlatformAdCost } from "./amazon-sp-api";

async function linkOrderToCustomer(
  orderId: string,
  customerName: string,
  customerEmail: string | null,
  customerPhone: string | null,
  shippingAddress?: string | null,
  shippingPostalCode?: string | null,
  shippingCity?: string | null,
  shippingCountry?: string | null,
  organizationId?: string | null,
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
      organizationId || undefined,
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

export async function syncStoreOrders(store: StoreWithConnection): Promise<SyncResult> {
  const credentials = store.connection?.additionalData as Record<string, string> | null;
  
  if (!credentials || Object.keys(credentials).length === 0) {
    return {
      success: false,
      ordersCount: 0,
      newOrdersCount: 0,
      errors: ["認証情報が設定されていません。店舗設定からAPI認証情報を入力してください。"],
    };
  }
  
  let decryptedCreds = decryptCredentials(credentials);

  decryptedCreds = await mergeSystemCredentialsForPlatform(store.platform, decryptedCreds);

  if (!hasValidCredentials(store.platform as PlatformType, decryptedCreds)) {
    return {
      success: false,
      ordersCount: 0,
      newOrdersCount: 0,
      errors: ["認証情報が不完全です。必要なすべての項目を入力してください。"],
    };
  }

  try {
    if (store.platform === "amazon_jp" || store.platform === "amazon_us") {
      return await syncAmazonOrders(store, decryptedCreds);
    } else if (store.platform === "shopify") {
      return await syncShopifyOrders(store, decryptedCreds);
    } else if (store.platform === "wix") {
      return await syncWixOrders(store, decryptedCreds);
    } else if (store.platform === "rakuten") {
      return await syncGenericOrders(store, decryptedCreds, "rakuten");
    } else if (store.platform === "yahoo_shopping") {
      return await syncGenericOrders(store, decryptedCreds, "yahoo_shopping");
    } else if (store.platform === "base") {
      return await syncGenericOrders(store, decryptedCreds, "base");
    } else if (store.platform === "color_me") {
      return await syncGenericOrders(store, decryptedCreds, "color_me");
    } else if (store.platform === "qoo10") {
      return await syncGenericOrders(store, decryptedCreds, "qoo10");
    } else if (store.platform === "ebay") {
      return await syncGenericOrders(store, decryptedCreds, "ebay");
    } else if (store.platform === "etsy") {
      return await syncGenericOrders(store, decryptedCreds, "etsy");
    } else if (store.platform === "makeshop") {
      return await syncGenericOrders(store, decryptedCreds, "makeshop");
    } else if (store.platform === "au_pay") {
      return await syncGenericOrders(store, decryptedCreds, "au_pay");
    } else if (store.platform === "mercari_shops") {
      return await syncGenericOrders(store, decryptedCreds, "mercari_shops");
    } else if (store.platform === "stores_jp") {
      return await syncGenericOrders(store, decryptedCreds, "stores_jp");
    } else if (store.platform === "futureshop") {
      return await syncGenericOrders(store, decryptedCreds, "futureshop");
    }
    
    return { success: false, ordersCount: 0, newOrdersCount: 0, errors: ["Unknown platform"] };
  } catch (error: any) {
    const errMsg = error?.message || String(error);
    console.warn(`Sync failed for "${store.name}" (${store.platform}): ${errMsg}`);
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
    return !!(credentials.shopDomain && ((credentials.clientId && credentials.clientSecret) || credentials.accessToken));
  } else if (platform === "wix") {
    return !!(credentials.siteId && credentials.accessToken);
  } else if (platform === "rakuten") {
    return !!(credentials.serviceSecret && credentials.licenseKey);
  } else if (platform === "yahoo_shopping") {
    return !!(credentials.accessToken && credentials.sellerId);
  } else if (platform === "base") {
    return !!(credentials.clientId && credentials.clientSecret && credentials.accessToken);
  } else if (platform === "color_me") {
    return !!(credentials.accessToken);
  } else if (platform === "qoo10") {
    return !!(credentials.apiKey);
  } else if (platform === "ebay") {
    return !!(credentials.clientId && credentials.clientSecret && credentials.refreshToken);
  } else if (platform === "etsy") {
    return !!(credentials.apiKey && credentials.accessToken && credentials.shopId);
  } else if (platform === "makeshop") {
    return !!(credentials.shopId && credentials.authToken);
  } else if (platform === "au_pay") {
    return !!(credentials.accessToken && credentials.shopId);
  } else if (platform === "mercari_shops") {
    return !!(credentials.accessToken && credentials.shopId);
  } else if (platform === "stores_jp") {
    return !!(credentials.accessToken && credentials.storeId);
  } else if (platform === "futureshop") {
    return !!(credentials.shopId && credentials.apiKey);
  }
  return false;
}

function decryptCredentials(credentials: Record<string, string>): Record<string, string> {
  const sensitiveFields = ["clientSecret", "refreshToken", "awsSecretAccessKey", "accessToken", "authToken", "apiKey", "serviceSecret", "licenseKey"];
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

export async function mergeSystemCredentialsForPlatform(platform: string, credentials: Record<string, string>): Promise<Record<string, string>> {
  if (platform === "amazon_jp" || platform === "amazon_us") {
    return mergeSystemAmazonCredentials(credentials);
  } else if (platform === "shopify") {
    return mergeSystemShopifyCredentials(credentials);
  } else if (platform === "base") {
    return mergeSystemBaseCredentials(credentials);
  } else if (platform === "ebay") {
    return mergeSystemEbayCredentials(credentials);
  } else if (platform === "etsy") {
    return mergeSystemEtsyCredentials(credentials);
  } else if (platform === "color_me") {
    return mergeSystemColorMeCredentials(credentials);
  }
  return credentials;
}

export async function mergeSystemShopifyCredentials(credentials: Record<string, string>): Promise<Record<string, string>> {
  const merged = { ...credentials };
  if (merged.clientId && merged.clientSecret) return merged;

  try {
    const [clientIdSetting, clientSecretSetting] = await Promise.all([
      storage.getSystemSetting("shopify_api_client_id"),
      storage.getSystemSetting("shopify_api_client_secret"),
    ]);
    if (!merged.clientId && clientIdSetting?.value) merged.clientId = clientIdSetting.value;
    if (!merged.clientSecret && clientSecretSetting?.value) {
      merged.clientSecret = clientSecretSetting.isEncrypted
        ? (decryptToken(clientSecretSetting.value) || clientSecretSetting.value)
        : clientSecretSetting.value;
    }
  } catch (error) {
    console.error("[sync] Failed to load system Shopify API credentials:", error);
  }
  return merged;
}

export async function mergeSystemEbayCredentials(credentials: Record<string, string>): Promise<Record<string, string>> {
  const merged = { ...credentials };
  if (merged.clientId && merged.clientSecret) return merged;

  try {
    const [clientIdSetting, clientSecretSetting, ruNameSetting] = await Promise.all([
      storage.getSystemSetting("ebay_api_client_id"),
      storage.getSystemSetting("ebay_api_client_secret"),
      storage.getSystemSetting("ebay_api_ru_name"),
    ]);
    if (!merged.clientId && clientIdSetting?.value) merged.clientId = clientIdSetting.value;
    if (!merged.clientSecret && clientSecretSetting?.value) {
      merged.clientSecret = clientSecretSetting.isEncrypted
        ? (decryptToken(clientSecretSetting.value) || clientSecretSetting.value)
        : clientSecretSetting.value;
    }
    if (!merged.ruName && ruNameSetting?.value) merged.ruName = ruNameSetting.value;
  } catch (error) {
    console.error("[sync] Failed to load system eBay API credentials:", error);
  }
  return merged;
}

export async function mergeSystemEtsyCredentials(credentials: Record<string, string>): Promise<Record<string, string>> {
  const merged = { ...credentials };
  if (merged.apiKey) return merged;

  try {
    const apiKeySetting = await storage.getSystemSetting("etsy_api_key");
    if (!merged.apiKey && apiKeySetting?.value) {
      merged.apiKey = apiKeySetting.isEncrypted
        ? (decryptToken(apiKeySetting.value) || apiKeySetting.value)
        : apiKeySetting.value;
    }
  } catch (error) {
    console.error("[sync] Failed to load system Etsy API credentials:", error);
  }
  return merged;
}

export async function mergeSystemColorMeCredentials(credentials: Record<string, string>): Promise<Record<string, string>> {
  const merged = { ...credentials };
  if (merged.clientId && merged.clientSecret) return merged;

  try {
    const [clientIdSetting, clientSecretSetting] = await Promise.all([
      storage.getSystemSetting("colorme_api_client_id"),
      storage.getSystemSetting("colorme_api_client_secret"),
    ]);
    if (!merged.clientId && clientIdSetting?.value) merged.clientId = clientIdSetting.value;
    if (!merged.clientSecret && clientSecretSetting?.value) {
      merged.clientSecret = clientSecretSetting.isEncrypted
        ? (decryptToken(clientSecretSetting.value) || clientSecretSetting.value)
        : clientSecretSetting.value;
    }
  } catch (error) {
    console.error("[sync] Failed to load system ColorMe API credentials:", error);
  }
  return merged;
}

export async function mergeSystemBaseCredentials(credentials: Record<string, string>): Promise<Record<string, string>> {
  const merged = { ...credentials };

  if (merged.clientId && merged.clientSecret) {
    return merged;
  }

  try {
    const [clientIdSetting, clientSecretSetting] = await Promise.all([
      storage.getSystemSetting("base_api_client_id"),
      storage.getSystemSetting("base_api_client_secret"),
    ]);

    if (!merged.clientId && clientIdSetting?.value) {
      merged.clientId = clientIdSetting.value;
    }
    if (!merged.clientSecret && clientSecretSetting?.value) {
      merged.clientSecret = clientSecretSetting.isEncrypted
        ? (decryptToken(clientSecretSetting.value) || clientSecretSetting.value)
        : clientSecretSetting.value;
    }
  } catch (error) {
    console.error("[sync] Failed to load system BASE API credentials:", error);
  }

  return merged;
}

export async function mergeSystemAmazonCredentials(credentials: Record<string, string>): Promise<Record<string, string>> {
  const merged = { ...credentials };
  
  if (merged.clientId && merged.clientSecret && merged.awsAccessKeyId && merged.awsSecretAccessKey) {
    return merged;
  }

  try {
    const [clientIdSetting, clientSecretSetting, awsKeySetting, awsSecretSetting] = await Promise.all([
      storage.getSystemSetting("sp_api_client_id"),
      storage.getSystemSetting("sp_api_client_secret"),
      storage.getSystemSetting("sp_api_aws_access_key"),
      storage.getSystemSetting("sp_api_aws_secret_key"),
    ]);

    if (!merged.clientId && clientIdSetting?.value) {
      merged.clientId = clientIdSetting.value;
    }
    if (!merged.clientSecret && clientSecretSetting?.value) {
      merged.clientSecret = clientSecretSetting.isEncrypted
        ? (decryptToken(clientSecretSetting.value) || clientSecretSetting.value)
        : clientSecretSetting.value;
    }
    if (!merged.awsAccessKeyId && awsKeySetting?.value) {
      merged.awsAccessKeyId = awsKeySetting.value;
    }
    if (!merged.awsSecretAccessKey && awsSecretSetting?.value) {
      merged.awsSecretAccessKey = awsSecretSetting.isEncrypted
        ? (decryptToken(awsSecretSetting.value) || awsSecretSetting.value)
        : awsSecretSetting.value;
    }
  } catch (error) {
    console.error("[sync] Failed to load system Amazon SP-API credentials:", error);
  }

  return merged;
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

  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

  let allOrders: any[] = [];
  let nextToken: string | undefined;
  
  try {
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
  } catch (error) {
    const errMsg = error instanceof Error ? error.message : String(error);
    console.error(`[amazon-sync] getOrders failed for store "${store.name}":`, errMsg);
    throw error;
  }

  let newOrdersCount = 0;
  const errors: string[] = [];

  for (const amazonOrder of allOrders) {
    try {
      const existingOrdersResult = await storage.getOrders({ search: amazonOrder.AmazonOrderId });
      if (existingOrdersResult.data.some(o => o.externalOrderId === amazonOrder.AmazonOrderId)) {
        continue;
      }

      await new Promise(resolve => setTimeout(resolve, 500));
      const orderItems = await client.getOrderItems(amazonOrder.AmazonOrderId);

      let orderDetail = amazonOrder;
      if (!amazonOrder.ShippingAddress?.Name && !amazonOrder.BuyerInfo?.BuyerName) {
        try {
          orderDetail = await client.getOrder(amazonOrder.AmazonOrderId);
        } catch (_e) {
          orderDetail = amazonOrder;
        }
      }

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
        customerName: orderDetail.ShippingAddress?.Name || orderDetail.BuyerInfo?.BuyerName || "Amazon購入者",
        customerEmail: orderDetail.BuyerInfo?.BuyerEmail || null,
        customerPhone: orderDetail.ShippingAddress?.Phone || null,
        shippingAddress: orderDetail.ShippingAddress?.AddressLine1 || null,
        shippingAddress2: orderDetail.ShippingAddress?.AddressLine2 || null,
        shippingPostalCode: orderDetail.ShippingAddress?.PostalCode || null,
        shippingCity: orderDetail.ShippingAddress?.City || null,
        shippingCountry: orderDetail.ShippingAddress?.CountryCode || null,
        fulfillmentChannel: amazonOrder.FulfillmentChannel || null,
        totalAmount: amazonOrder.OrderTotal?.Amount || "0",
        currency: amazonOrder.OrderTotal?.CurrencyCode || "JPY",
        orderDate: new Date(amazonOrder.PurchaseDate),
      });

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
        orderDetail.ShippingAddress?.Name || orderDetail.BuyerInfo?.BuyerName || "Amazon購入者",
        orderDetail.BuyerInfo?.BuyerEmail || null,
        orderDetail.ShippingAddress?.Phone || null,
        orderDetail.ShippingAddress?.AddressLine1 || null,
        orderDetail.ShippingAddress?.PostalCode || null,
        orderDetail.ShippingAddress?.City || null,
        orderDetail.ShippingAddress?.CountryCode || null,
        store.organizationId,
      );

      onOrderCreated(order).catch(err => console.error(`[Automation] Error for order ${order.id}:`, err));

      newOrdersCount++;
    } catch (error) {
      const errMsg = error instanceof Error ? error.message : String(error);
      console.error(`[amazon-sync] Order ${amazonOrder.AmazonOrderId} failed:`, errMsg);
      errors.push(`Order ${amazonOrder.AmazonOrderId}: ${errMsg}`);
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
      const existingOrdersResult = await storage.getOrders({ search: shopifyOrder.name });
      if (existingOrdersResult.data.some(o => o.externalOrderId === shopifyOrder.name)) {
        continue;
      }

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
        store.organizationId,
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
      console.log(`WIX Order ${wixOrder.id} raw data:`, JSON.stringify({
        buyerInfo: wixOrder.buyerInfo,
        recipientInfo: (wixOrder as any).recipientInfo,
        shippingInfo: wixOrder.shippingInfo,
        billingInfo: (wixOrder as any).billingInfo,
      }, null, 2));

      const mapped = mapWixOrderToInternal(wixOrder, store.id);
      const wixOrderNumber = String(wixOrder.number);

      const [byNumberResult, byUuidResult] = await Promise.all([
        storage.getOrders({ search: wixOrderNumber }),
        storage.getOrders({ search: wixOrder.id }),
      ]);

      const existingByNumber = byNumberResult.data.find(o => o.externalOrderId === wixOrderNumber);
      const existingByUuid = byUuidResult.data.find(o => o.externalOrderId === wixOrder.id);
      const existingOrder = existingByNumber || existingByUuid;

      if (existingOrder) {
        const updateData: Partial<InsertOrder> = {
          customerName: mapped.order.customerName,
          customerEmail: mapped.order.customerEmail,
          customerPhone: mapped.order.customerPhone,
          shippingAddress: mapped.order.shippingAddress,
          shippingPostalCode: mapped.order.shippingPostalCode,
          shippingCity: mapped.order.shippingCity,
          shippingCountry: mapped.order.shippingCountry,
          status: mapped.order.status,
        };
        if (existingByUuid && !existingByNumber) {
          updateData.externalOrderId = wixOrderNumber;
          console.log(`[wix-sync] Migrating order ${wixOrder.id} → #${wixOrderNumber}`);
        }
        await storage.updateOrder(existingOrder.id, updateData);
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
            store.organizationId,
          );
        }
        continue;
      }

      const order = await storage.createOrder(mapped.order);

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
        store.organizationId,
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

async function syncGenericOrders(
  store: StoreWithConnection,
  credentials: Record<string, string>,
  platform: string
): Promise<SyncResult> {
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

  let mappedOrders: { order: any; items: any[] }[] = [];

  if (platform === "rakuten") {
    const client = createRakutenClient({ serviceSecret: credentials.serviceSecret, licenseKey: credentials.licenseKey });
    const orders = await client.getOrders({ startDate: sevenDaysAgo, limit: 30 });
    mappedOrders = orders.map(o => mapRakutenOrderToInternal(o, store.id));
  } else if (platform === "yahoo_shopping") {
    const client = createYahooShoppingClient({ accessToken: credentials.accessToken, sellerId: credentials.sellerId });
    const orders = await client.getOrders({ startDate: sevenDaysAgo, limit: 30 });
    mappedOrders = orders.map(o => mapYahooShoppingOrderToInternal(o, store.id));
  } else if (platform === "base") {
    const client = createBaseClient({ clientId: credentials.clientId, clientSecret: credentials.clientSecret, accessToken: credentials.accessToken, refreshToken: credentials.refreshToken || "" });
    const orders = await client.getOrders({ startDate: sevenDaysAgo, limit: 20 });
    mappedOrders = orders.map(o => mapBaseOrderToInternal(o, store.id));
  } else if (platform === "color_me") {
    const client = createColorMeClient({ accessToken: credentials.accessToken, clientId: credentials.clientId || "", clientSecret: credentials.clientSecret || "" });
    const orders = await client.getOrders({ createdAfter: sevenDaysAgo, limit: 50 });
    mappedOrders = orders.map(o => mapColorMeOrderToInternal(o, store.id));
  } else if (platform === "qoo10") {
    const client = createQoo10Client({ apiKey: credentials.apiKey, userInfo: credentials.userInfo || "" });
    const orders = await client.getOrders({ startDate: sevenDaysAgo });
    mappedOrders = orders.map(o => mapQoo10OrderToInternal(o, store.id));
  } else if (platform === "ebay") {
    const client = createEbayClient({ clientId: credentials.clientId, clientSecret: credentials.clientSecret, refreshToken: credentials.refreshToken });
    const orders = await client.getOrders({ createdAfter: sevenDaysAgo, limit: 50 });
    mappedOrders = orders.map(o => mapEbayOrderToInternal(o, store.id));
  } else if (platform === "etsy") {
    const client = createEtsyClient({ apiKey: credentials.apiKey, accessToken: credentials.accessToken, shopId: credentials.shopId });
    const orders = await client.getOrders({ createdAfter: sevenDaysAgo, limit: 25 });
    mappedOrders = orders.map(o => mapEtsyOrderToInternal(o, store.id));
  } else if (platform === "makeshop") {
    const client = createMakeShopClient({ shopId: credentials.shopId, authToken: credentials.authToken });
    const orders = await client.getOrders({ startDate: sevenDaysAgo, limit: 50 });
    mappedOrders = orders.map(o => mapMakeShopOrderToInternal(o, store.id));
  } else if (platform === "au_pay") {
    const client = createAuPayClient({ shopId: credentials.shopId, accessToken: credentials.accessToken, apiKey: credentials.apiKey || "" });
    const orders = await client.getOrders({ startDate: sevenDaysAgo, limit: 50 });
    mappedOrders = orders.map(o => mapAuPayOrderToInternal(o, store.id));
  } else if (platform === "mercari_shops") {
    const client = createMercariClient({ shopId: credentials.shopId, accessToken: credentials.accessToken });
    const orders = await client.getOrders({ startDate: sevenDaysAgo, limit: 50 });
    mappedOrders = orders.map(o => mapMercariOrderToInternal(o, store.id));
  } else if (platform === "stores_jp") {
    const client = createStoresClient({ accessToken: credentials.accessToken, storeId: credentials.storeId });
    const orders = await client.getOrders({ startDate: sevenDaysAgo, limit: 50 });
    mappedOrders = orders.map(o => mapStoresOrderToInternal(o, store.id));
  } else if (platform === "futureshop") {
    const client = createFutureshopClient({ shopId: credentials.shopId, apiKey: credentials.apiKey });
    const orders = await client.getOrders({ startDate: sevenDaysAgo, limit: 50 });
    mappedOrders = orders.map(o => mapFutureshopOrderToInternal(o, store.id));
  }

  let newOrdersCount = 0;
  const errors: string[] = [];

  for (const mapped of mappedOrders) {
    try {
      const existingOrdersResult = await storage.getOrders({ search: mapped.order.externalOrderId });
      const existingOrder = existingOrdersResult.data.find(o => o.externalOrderId === mapped.order.externalOrderId);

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
            store.organizationId,
          );
        }
        continue;
      }

      const order = await storage.createOrder(mapped.order);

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
        store.organizationId,
      );

      onOrderCreated(order).catch(err => console.error(`[Automation] Error for order ${order.id}:`, err));

      newOrdersCount++;
    } catch (error) {
      errors.push(`Order ${mapped.order.externalOrderId}: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  return {
    success: errors.length === 0,
    ordersCount: mappedOrders.length,
    newOrdersCount,
    errors,
  };
}

interface ProductSyncResult {
  success: boolean;
  totalCount: number;
  newCount: number;
  updatedCount: number;
  errors: string[];
}

export async function syncStoreProducts(store: StoreWithConnection): Promise<ProductSyncResult> {
  const credentials = store.connection?.additionalData as Record<string, string> | null;

  if (!credentials || Object.keys(credentials).length === 0) {
    return {
      success: false,
      totalCount: 0,
      newCount: 0,
      updatedCount: 0,
      errors: ["認証情報が設定されていません。店舗設定からAPI認証情報を入力してください。"],
    };
  }

  let decryptedCreds = decryptCredentials(credentials);

  decryptedCreds = await mergeSystemCredentialsForPlatform(store.platform, decryptedCreds);

  if (!hasValidCredentials(store.platform as PlatformType, decryptedCreds)) {
    return {
      success: false,
      totalCount: 0,
      newCount: 0,
      updatedCount: 0,
      errors: ["認証情報が不完全です。必要なすべての項目を入力してください。"],
    };
  }

  try {
    const products = await fetchPlatformProducts(store.platform as string, decryptedCreds);

    let newCount = 0;
    let updatedCount = 0;
    const errors: string[] = [];
    const orgId = store.organizationId;

    if (!orgId) {
      return { success: false, totalCount: 0, newCount: 0, updatedCount: 0, errors: ["店舗に組織が紐づいていません"] };
    }

    for (let i = 0; i < products.length; i++) {
      const p = products[i];
      try {
        if (!p.name || p.name.trim() === "") continue;

        const productData: any = {
          name: p.name.trim(),
          organizationId: orgId,
        };
        if (p.sku) productData.sku = p.sku.trim();
        if (p.janCode) productData.janCode = p.janCode.trim();
        if (p.category) productData.category = p.category.trim();
        if (p.unitPrice) productData.unitPrice = p.unitPrice;
        if (p.costPrice) productData.costPrice = p.costPrice;
        if (p.description) productData.description = p.description.substring(0, 2000);
        if (p.imageUrl) productData.imageUrl = p.imageUrl;

        if (productData.sku) {
          const existing = await storage.getProductBySkuAndOrg(productData.sku, orgId);
          if (existing) {
            const { organizationId, ...updateData } = productData;
            await storage.updateProduct(existing.id, updateData);
            updatedCount++;
            continue;
          }
        }

        await storage.createProduct(productData);
        newCount++;
      } catch (err) {
        errors.push(`商品${i + 1} (${p.name || "不明"}): ${err instanceof Error ? err.message : String(err)}`);
      }
    }

    if (newCount > 0) {
      try { await storage.recalculateUsageCounts(orgId); } catch {}
    }

    return {
      success: errors.length === 0,
      totalCount: products.length,
      newCount,
      updatedCount,
      errors,
    };
  } catch (error: any) {
    const errMsg = error?.message || String(error);
    console.warn(`Product sync failed for "${store.name}" (${store.platform}): ${errMsg}`);
    return {
      success: false,
      totalCount: 0,
      newCount: 0,
      updatedCount: 0,
      errors: [error instanceof Error ? error.message : String(error)],
    };
  }
}

async function fetchPlatformProducts(platform: string, credentials: Record<string, string>): Promise<PlatformProduct[]> {
  const limit = 100;

  if (platform === "amazon_jp" || platform === "amazon_us") {
    const client = createAmazonClient(platform as "amazon_jp" | "amazon_us", {
      clientId: credentials.clientId,
      clientSecret: credentials.clientSecret,
      refreshToken: credentials.refreshToken,
      awsAccessKeyId: credentials.awsAccessKeyId,
      awsSecretAccessKey: credentials.awsSecretAccessKey,
      sellerId: credentials.sellerId,
    });
    return client.getProducts({ limit });
  } else if (platform === "shopify") {
    const client = createShopifyClient({
      shopDomain: credentials.shopDomain,
      clientId: credentials.clientId,
      clientSecret: credentials.clientSecret,
    });
    return client.getProducts({ limit });
  } else if (platform === "wix") {
    const { createWixClient } = await import("./wix-api");
    const client = createWixClient({
      siteId: credentials.siteId,
      accessToken: credentials.accessToken,
    });
    return client.getProducts({ limit });
  } else if (platform === "rakuten") {
    const client = createRakutenClient({ serviceSecret: credentials.serviceSecret, licenseKey: credentials.licenseKey });
    return client.getProducts({ limit });
  } else if (platform === "yahoo_shopping") {
    const client = createYahooShoppingClient({ accessToken: credentials.accessToken, sellerId: credentials.sellerId });
    return client.getProducts({ limit });
  } else if (platform === "base") {
    const client = createBaseClient({ clientId: credentials.clientId, clientSecret: credentials.clientSecret, accessToken: credentials.accessToken, refreshToken: credentials.refreshToken || "" });
    return client.getProducts({ limit });
  } else if (platform === "color_me") {
    const client = createColorMeClient({ accessToken: credentials.accessToken, clientId: credentials.clientId || "", clientSecret: credentials.clientSecret || "" });
    return client.getProducts({ limit });
  } else if (platform === "qoo10") {
    const client = createQoo10Client({ apiKey: credentials.apiKey, userInfo: credentials.userInfo || "" });
    return client.getProducts({ limit });
  } else if (platform === "ebay") {
    const client = createEbayClient({ clientId: credentials.clientId, clientSecret: credentials.clientSecret, refreshToken: credentials.refreshToken });
    return client.getProducts({ limit });
  } else if (platform === "etsy") {
    const client = createEtsyClient({ apiKey: credentials.apiKey, accessToken: credentials.accessToken, shopId: credentials.shopId });
    return client.getProducts({ limit });
  } else if (platform === "makeshop") {
    const client = createMakeShopClient({ shopId: credentials.shopId, authToken: credentials.authToken });
    return client.getProducts({ limit });
  } else if (platform === "au_pay") {
    const client = createAuPayClient({ shopId: credentials.shopId, accessToken: credentials.accessToken, apiKey: credentials.apiKey || "" });
    return client.getProducts({ limit });
  } else if (platform === "mercari_shops") {
    const client = createMercariClient({ shopId: credentials.shopId, accessToken: credentials.accessToken });
    return client.getProducts({ limit });
  } else if (platform === "stores_jp") {
    const client = createStoresClient({ accessToken: credentials.accessToken, storeId: credentials.storeId });
    return client.getProducts({ limit });
  } else if (platform === "futureshop") {
    const { createFutureshopClient } = await import("./futureshop-api");
    const client = createFutureshopClient({ shopId: credentials.shopId, apiKey: credentials.apiKey });
    return client.getProducts({ limit });
  }

  return [];
}

function createPlatformClient(platform: string, credentials: Record<string, string>): any {
  if (platform === "amazon_jp" || platform === "amazon_us") {
    return createAmazonClient(platform as "amazon_jp" | "amazon_us", {
      clientId: credentials.clientId, clientSecret: credentials.clientSecret,
      refreshToken: credentials.refreshToken, awsAccessKeyId: credentials.awsAccessKeyId,
      awsSecretAccessKey: credentials.awsSecretAccessKey, sellerId: credentials.sellerId,
    });
  } else if (platform === "shopify") {
    return createShopifyClient({ shopDomain: credentials.shopDomain, clientId: credentials.clientId, clientSecret: credentials.clientSecret });
  } else if (platform === "wix") {
    const { createWixClient: cw } = require("./wix-api");
    return cw({ siteId: credentials.siteId, accessToken: credentials.accessToken });
  } else if (platform === "rakuten") {
    return createRakutenClient({ serviceSecret: credentials.serviceSecret, licenseKey: credentials.licenseKey });
  } else if (platform === "yahoo_shopping") {
    return createYahooShoppingClient({ accessToken: credentials.accessToken, sellerId: credentials.sellerId });
  } else if (platform === "base") {
    return createBaseClient({ clientId: credentials.clientId, clientSecret: credentials.clientSecret, accessToken: credentials.accessToken, refreshToken: credentials.refreshToken || "" });
  } else if (platform === "color_me") {
    return createColorMeClient({ accessToken: credentials.accessToken, clientId: credentials.clientId || "", clientSecret: credentials.clientSecret || "" });
  } else if (platform === "qoo10") {
    return createQoo10Client({ apiKey: credentials.apiKey, userInfo: credentials.userInfo || "" });
  } else if (platform === "ebay") {
    return createEbayClient({ clientId: credentials.clientId, clientSecret: credentials.clientSecret, refreshToken: credentials.refreshToken });
  } else if (platform === "etsy") {
    return createEtsyClient({ apiKey: credentials.apiKey, accessToken: credentials.accessToken, shopId: credentials.shopId });
  } else if (platform === "makeshop") {
    return createMakeShopClient({ shopId: credentials.shopId, authToken: credentials.authToken });
  } else if (platform === "au_pay") {
    return createAuPayClient({ shopId: credentials.shopId, accessToken: credentials.accessToken, apiKey: credentials.apiKey || "" });
  } else if (platform === "mercari_shops") {
    return createMercariClient({ shopId: credentials.shopId, accessToken: credentials.accessToken });
  } else if (platform === "stores_jp") {
    return createStoresClient({ accessToken: credentials.accessToken, storeId: credentials.storeId });
  } else if (platform === "futureshop") {
    const { createFutureshopClient: cf } = require("./futureshop-api");
    return cf({ shopId: credentials.shopId, apiKey: credentials.apiKey });
  }
  return null;
}

interface CustomerSyncResult {
  success: boolean;
  totalCount: number;
  newCount: number;
  updatedCount: number;
  errors: string[];
}

export async function syncStoreCustomers(store: StoreWithConnection): Promise<CustomerSyncResult> {
  const credentials = store.connection?.additionalData as Record<string, string> | null;
  if (!credentials || Object.keys(credentials).length === 0) {
    return { success: false, totalCount: 0, newCount: 0, updatedCount: 0, errors: ["認証情報が設定されていません"] };
  }
  if (!hasValidCredentials(store.platform as PlatformType, credentials)) {
    return { success: false, totalCount: 0, newCount: 0, updatedCount: 0, errors: ["認証情報が不完全です"] };
  }
  const orgId = store.organizationId;
  if (!orgId) {
    return { success: false, totalCount: 0, newCount: 0, updatedCount: 0, errors: ["店舗に組織が紐づいていません"] };
  }

  const customerSupportedPlatforms = ["shopify", "wix", "color_me", "makeshop", "futureshop"];
  if (!customerSupportedPlatforms.includes(store.platform as string)) {
    return { success: true, totalCount: 0, newCount: 0, updatedCount: 0, errors: [] };
  }

  const decryptedCreds = decryptCredentials(credentials);
  try {
    const client = createPlatformClient(store.platform as string, decryptedCreds);
    if (!client) return { success: true, totalCount: 0, newCount: 0, updatedCount: 0, errors: [] };
    const customers: PlatformCustomer[] = await client.getCustomers({ limit: 200 });

    let newCount = 0;
    let updatedCount = 0;
    const errors: string[] = [];

    for (const c of customers) {
      try {
        if (!c.name || c.name.trim() === "") continue;

        if (c.email) {
          const existing = await storage.getCustomers({ organizationId: orgId, search: c.email, limit: 1 });
          if (existing.data.length > 0) {
            updatedCount++;
            continue;
          }
        }

        await storage.createCustomer({
          organizationId: orgId,
          canonicalName: c.name.trim(),
          email: c.email || null,
          phone: c.phone || null,
          address: c.address || null,
          postalCode: c.postalCode || null,
          city: c.city || null,
          country: c.country || null,
          note: `${store.name}から同期`,
        });
        newCount++;
      } catch (err) {
        errors.push(`顧客 ${c.name || "不明"}: ${err instanceof Error ? err.message : String(err)}`);
      }
    }

    return { success: errors.length === 0, totalCount: customers.length, newCount, updatedCount, errors };
  } catch (error: any) {
    console.warn(`Customer sync failed for "${store.name}" (${store.platform}): ${error?.message}`);
    return { success: false, totalCount: 0, newCount: 0, updatedCount: 0, errors: [error instanceof Error ? error.message : String(error)] };
  }
}

interface InventorySyncResult {
  success: boolean;
  totalCount: number;
  updatedCount: number;
  skippedCount: number;
  errors: string[];
}

export async function syncStoreInventory(store: StoreWithConnection): Promise<InventorySyncResult> {
  const credentials = store.connection?.additionalData as Record<string, string> | null;
  if (!credentials || Object.keys(credentials).length === 0) {
    return { success: false, totalCount: 0, updatedCount: 0, skippedCount: 0, errors: ["認証情報が設定されていません"] };
  }
  let decryptedCredsInv = decryptCredentials(credentials);
  decryptedCredsInv = await mergeSystemCredentialsForPlatform(store.platform, decryptedCredsInv);
  if (!hasValidCredentials(store.platform as PlatformType, decryptedCredsInv)) {
    return { success: false, totalCount: 0, updatedCount: 0, skippedCount: 0, errors: ["認証情報が不完全です"] };
  }
  const orgId = store.organizationId;
  if (!orgId) {
    return { success: false, totalCount: 0, updatedCount: 0, skippedCount: 0, errors: ["店舗に組織が紐づいていません"] };
  }

  try {
    const client = createPlatformClient(store.platform as string, decryptedCredsInv);
    if (!client) return { success: true, totalCount: 0, updatedCount: 0, skippedCount: 0, errors: [] };
    const inventoryItems: PlatformInventoryItem[] = await client.getInventory({ limit: 200 });

    let updatedCount = 0;
    let skippedCount = 0;
    const errors: string[] = [];

    for (const item of inventoryItems) {
      try {
        if (!item.sku || item.sku.trim() === "") { skippedCount++; continue; }
        const product = await storage.getProductBySkuAndOrg(item.sku.trim(), orgId);
        if (!product) { skippedCount++; continue; }

        await storage.updateInventory(product.id, store.id, item.quantity);
        updatedCount++;
      } catch (err) {
        errors.push(`在庫 ${item.sku || "不明"}: ${err instanceof Error ? err.message : String(err)}`);
      }
    }

    return { success: errors.length === 0, totalCount: inventoryItems.length, updatedCount, skippedCount, errors };
  } catch (error: any) {
    console.warn(`Inventory sync failed for "${store.name}" (${store.platform}): ${error?.message}`);
    return { success: false, totalCount: 0, updatedCount: 0, skippedCount: 0, errors: [error instanceof Error ? error.message : String(error)] };
  }
}

interface ShipmentSyncResult {
  success: boolean;
  totalCount: number;
  newCount: number;
  skippedCount: number;
  errors: string[];
}

export async function syncStoreShipments(store: StoreWithConnection): Promise<ShipmentSyncResult> {
  const shipmentSupportedPlatforms = ["shopify", "wix", "qoo10"];
  if (!shipmentSupportedPlatforms.includes(store.platform as string)) {
    return { success: true, totalCount: 0, newCount: 0, skippedCount: 0, errors: [] };
  }

  const credentials = store.connection?.additionalData as Record<string, string> | null;
  if (!credentials || Object.keys(credentials).length === 0) {
    return { success: false, totalCount: 0, newCount: 0, skippedCount: 0, errors: ["認証情報が設定されていません"] };
  }
  if (!hasValidCredentials(store.platform as PlatformType, credentials)) {
    return { success: false, totalCount: 0, newCount: 0, skippedCount: 0, errors: ["認証情報が不完全です"] };
  }
  const orgId = store.organizationId;
  if (!orgId) {
    return { success: false, totalCount: 0, newCount: 0, skippedCount: 0, errors: ["店舗に組織が紐づいていません"] };
  }

  const decryptedCreds = decryptCredentials(credentials);
  try {
    const client = createPlatformClient(store.platform as string, decryptedCreds);
    if (!client) return { success: true, totalCount: 0, newCount: 0, skippedCount: 0, errors: [] };
    const shipments: PlatformShipment[] = await client.getShipments({ limit: 100 });

    let newCount = 0;
    let skippedCount = 0;
    const errors: string[] = [];

    for (const s of shipments) {
      try {
        if (!s.trackingNumber || s.trackingNumber.trim() === "") { skippedCount++; continue; }

        const orders = await storage.getOrders({ organizationId: orgId });
        const matchingOrder = orders.data.find(o => o.externalOrderId === s.externalOrderId && o.storeId === store.id);
        if (!matchingOrder) { skippedCount++; continue; }

        const existingShipments = await storage.getShipments(orgId);
        const alreadyExists = existingShipments.some(
          es => es.trackingNumber === s.trackingNumber && es.orderId === matchingOrder.id
        );
        if (alreadyExists) { skippedCount++; continue; }

        await storage.createShipment({
          orderId: matchingOrder.id,
          carrier: s.carrier || "不明",
          trackingNumber: s.trackingNumber.trim(),
          shippedAt: s.shippedAt ? new Date(s.shippedAt) : new Date(),
          syncedToExternal: true,
          externalFulfillmentId: s.externalFulfillmentId || null,
        });
        newCount++;
      } catch (err) {
        errors.push(`出荷 ${s.trackingNumber || "不明"}: ${err instanceof Error ? err.message : String(err)}`);
      }
    }

    return { success: errors.length === 0, totalCount: shipments.length, newCount, skippedCount, errors };
  } catch (error: any) {
    console.warn(`Shipment sync failed for "${store.name}" (${store.platform}): ${error?.message}`);
    return { success: false, totalCount: 0, newCount: 0, skippedCount: 0, errors: [error instanceof Error ? error.message : String(error)] };
  }
}

interface AdCostSyncResult {
  success: boolean;
  totalCount: number;
  newCount: number;
  skippedCount: number;
  errors: string[];
}

export async function syncStoreAdCosts(store: StoreWithConnection): Promise<AdCostSyncResult> {
  const credentials = store.connection?.additionalData as Record<string, string> | null;
  if (!credentials || Object.keys(credentials).length === 0) {
    return { success: false, totalCount: 0, newCount: 0, skippedCount: 0, errors: ["認証情報が設定されていません"] };
  }
  if (!hasValidCredentials(store.platform as PlatformType, credentials)) {
    return { success: false, totalCount: 0, newCount: 0, skippedCount: 0, errors: ["認証情報が不完全です"] };
  }
  const orgId = store.organizationId;
  if (!orgId) {
    return { success: false, totalCount: 0, newCount: 0, skippedCount: 0, errors: ["店舗に組織が紐づいていません"] };
  }

  const decryptedCreds = decryptCredentials(credentials);
  try {
    const client = createPlatformClient(store.platform as string, decryptedCreds);
    if (!client) return { success: true, totalCount: 0, newCount: 0, skippedCount: 0, errors: [] };
    const adCosts: PlatformAdCost[] = await client.getAdCosts({ limit: 100 });

    let newCount = 0;
    let skippedCount = 0;
    const errors: string[] = [];

    for (const ac of adCosts) {
      try {
        if (!ac.campaignName || !ac.costAmount) { skippedCount++; continue; }

        const existingAdCosts = await storage.getAdCosts(orgId, {
          platform: store.platform,
          dateFrom: ac.periodStart,
          dateTo: ac.periodEnd,
        });
        const alreadyExists = existingAdCosts.some(
          e => e.campaignName === ac.campaignName && e.costAmount === ac.costAmount
        );
        if (alreadyExists) { skippedCount++; continue; }

        await storage.createAdCost({
          organizationId: orgId,
          platform: store.platform as PlatformType,
          campaignName: ac.campaignName,
          costAmount: ac.costAmount,
          currency: ac.currency || "JPY",
          periodStart: new Date(ac.periodStart),
          periodEnd: new Date(ac.periodEnd),
          note: `${store.name}から自動取得`,
        });
        newCount++;
      } catch (err) {
        errors.push(`広告費 ${ac.campaignName || "不明"}: ${err instanceof Error ? err.message : String(err)}`);
      }
    }

    return { success: errors.length === 0, totalCount: adCosts.length, newCount, skippedCount, errors };
  } catch (error: any) {
    console.warn(`Ad cost sync failed for "${store.name}" (${store.platform}): ${error?.message}`);
    return { success: false, totalCount: 0, newCount: 0, skippedCount: 0, errors: [error instanceof Error ? error.message : String(error)] };
  }
}
