import { storage } from "../storage";
import { decryptToken } from "../encryption";
import { createAmazonClient } from "./amazon-sp-api";
import { createShopifyClient } from "./shopify-api";
import { createWixClient } from "./wix-api";
import { createRakutenClient } from "./rakuten-api";
import { createYahooShoppingClient } from "./yahoo-shopping-api";
import { createBaseClient } from "./base-api";
import { createColorMeClient } from "./colorme-api";
import { createQoo10Client } from "./qoo10-api";
import { createEbayClient } from "./ebay-api";
import { createEtsyClient } from "./etsy-api";
import { createMakeShopClient } from "./makeshop-api";
import { createAuPayClient } from "./aupay-api";
import { createMercariClient } from "./mercari-api";
import { createStoresClient } from "./stores-api";
import { createFutureshopClient } from "./futureshop-api";
import type { Order, StoreWithConnection, Shipment, PlatformType } from "@shared/schema";

interface ShipmentConfirmationResult {
  success: boolean;
  externalFulfillmentId?: string;
  error?: string;
}

export async function confirmShipmentToExternalPlatform(
  order: Order,
  store: StoreWithConnection,
  shipment: Shipment
): Promise<ShipmentConfirmationResult> {
  const credentials = store.connection?.additionalData as Record<string, string> | null;
  
  if (!credentials || !hasValidCredentials(store.platform as PlatformType, credentials)) {
    console.log("No valid credentials for external shipment confirmation");
    return { 
      success: false,
      error: "外部プラットフォームへの出荷連携には認証情報が必要です。店舗設定からAPI認証情報を入力してください。",
    };
  }

  const decryptedCreds = decryptCredentials(credentials);

  try {
    if (store.platform === "amazon_jp" || store.platform === "amazon_us") {
      return await confirmAmazonShipment(order, store, shipment, decryptedCreds);
    } else if (store.platform === "shopify") {
      return await confirmShopifyShipment(order, store, shipment, decryptedCreds);
    } else if (store.platform === "wix") {
      return await confirmWixShipment(order, store, shipment, decryptedCreds);
    } else if (store.platform === "rakuten") {
      return await confirmGenericShipment(order, store, shipment, decryptedCreds, "rakuten");
    } else if (store.platform === "yahoo_shopping") {
      return await confirmGenericShipment(order, store, shipment, decryptedCreds, "yahoo_shopping");
    } else if (store.platform === "base") {
      return await confirmGenericShipment(order, store, shipment, decryptedCreds, "base");
    } else if (store.platform === "color_me") {
      return await confirmGenericShipment(order, store, shipment, decryptedCreds, "color_me");
    } else if (store.platform === "qoo10") {
      return await confirmGenericShipment(order, store, shipment, decryptedCreds, "qoo10");
    } else if (store.platform === "ebay") {
      return await confirmGenericShipment(order, store, shipment, decryptedCreds, "ebay");
    } else if (store.platform === "etsy") {
      return await confirmGenericShipment(order, store, shipment, decryptedCreds, "etsy");
    } else if (store.platform === "makeshop") {
      return await confirmGenericShipment(order, store, shipment, decryptedCreds, "makeshop");
    } else if (store.platform === "au_pay") {
      return await confirmGenericShipment(order, store, shipment, decryptedCreds, "au_pay");
    } else if (store.platform === "mercari_shops") {
      return await confirmGenericShipment(order, store, shipment, decryptedCreds, "mercari_shops");
    } else if (store.platform === "stores_jp") {
      return await confirmGenericShipment(order, store, shipment, decryptedCreds, "stores_jp");
    } else if (store.platform === "futureshop") {
      return await confirmGenericShipment(order, store, shipment, decryptedCreds, "futureshop");
    }
    
    return { success: false, error: "Unknown platform" };
  } catch (error) {
    console.error("Failed to confirm shipment to external platform:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : String(error),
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
    return !!(credentials.shopDomain && credentials.accessToken);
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

function mapCarrierToAmazon(carrier: string): string {
  const carrierMap: Record<string, string> = {
    yamato: "YAMATO",
    sagawa: "SAGAWA",
    japan_post: "JAPANPOST",
    fedex: "FedEx",
    ups: "UPS",
    dhl: "DHL",
    usps: "USPS",
    other: "Other",
  };
  return carrierMap[carrier] || "Other";
}

function mapCarrierToShopify(carrier: string): string {
  const carrierMap: Record<string, string> = {
    yamato: "Yamato Transport",
    sagawa: "Sagawa Express",
    japan_post: "Japan Post",
    fedex: "FedEx",
    ups: "UPS",
    dhl: "DHL Express",
    usps: "USPS",
    other: "Other",
  };
  return carrierMap[carrier] || carrier;
}

function mapCarrierToWix(carrier: string): string {
  const carrierMap: Record<string, string> = {
    yamato: "Yamato Transport",
    sagawa: "Sagawa Express",
    japan_post: "Japan Post",
    fedex: "FedEx",
    ups: "UPS",
    dhl: "DHL Express",
    usps: "USPS",
    other: "Other",
  };
  return carrierMap[carrier] || carrier;
}

function mapCarrierToGeneric(carrier: string): string {
  const carrierMap: Record<string, string> = {
    yamato: "ヤマト運輸",
    sagawa: "佐川急便",
    japan_post: "日本郵便",
    fedex: "FedEx",
    ups: "UPS",
    dhl: "DHL",
    usps: "USPS",
    other: "その他",
  };
  return carrierMap[carrier] || carrier;
}

async function confirmAmazonShipment(
  order: Order,
  store: StoreWithConnection,
  shipment: Shipment,
  credentials: Record<string, string>
): Promise<ShipmentConfirmationResult> {
  const client = createAmazonClient(store.platform as "amazon_jp" | "amazon_us", {
    clientId: credentials.clientId,
    clientSecret: credentials.clientSecret,
    refreshToken: credentials.refreshToken,
    awsAccessKeyId: credentials.awsAccessKeyId,
    awsSecretAccessKey: credentials.awsSecretAccessKey,
    sellerId: credentials.sellerId,
  });

  const orderItems = await storage.getOrderItems(order.id);

  await client.confirmShipment({
    orderId: order.externalOrderId,
    packageDetails: {
      carrierCode: mapCarrierToAmazon(shipment.carrier),
      trackingNumber: shipment.trackingNumber || "",
      shipDate: new Date(),
      orderItems: orderItems.map(item => ({
        orderItemId: item.sku || item.id,
        quantity: item.quantity,
      })),
    },
  });

  return {
    success: true,
    externalFulfillmentId: order.externalOrderId,
  };
}

async function confirmShopifyShipment(
  order: Order,
  store: StoreWithConnection,
  shipment: Shipment,
  credentials: Record<string, string>
): Promise<ShipmentConfirmationResult> {
  const client = createShopifyClient({
    shopDomain: credentials.shopDomain,
    clientId: credentials.clientId,
    clientSecret: credentials.clientSecret,
  });

  const orderItems = await storage.getOrderItems(order.id);

  const orderIdMatch = order.externalOrderId.match(/\d+/);
  const shopifyOrderId = orderIdMatch ? parseInt(orderIdMatch[0], 10) : 0;
  
  const result = await client.createFulfillment({
    orderId: shopifyOrderId,
    trackingNumber: shipment.trackingNumber || "",
    trackingCompany: mapCarrierToShopify(shipment.carrier),
    notifyCustomer: true,
  });

  return {
    success: true,
    externalFulfillmentId: String(result.id),
  };
}

async function confirmWixShipment(
  order: Order,
  store: StoreWithConnection,
  shipment: Shipment,
  credentials: Record<string, string>
): Promise<ShipmentConfirmationResult> {
  const client = createWixClient({
    siteId: credentials.siteId,
    accessToken: credentials.accessToken,
  });

  const orderItems = await storage.getOrderItems(order.id);

  const result = await client.createFulfillment(
    order.externalOrderId,
    {
      carrier: mapCarrierToWix(shipment.carrier),
      trackingNumber: shipment.trackingNumber || "",
    },
    orderItems.map(item => item.id)
  );

  return {
    success: true,
    externalFulfillmentId: result.id,
  };
}

async function confirmGenericShipment(
  order: Order,
  store: StoreWithConnection,
  shipment: Shipment,
  credentials: Record<string, string>,
  platform: string
): Promise<ShipmentConfirmationResult> {
  const carrier = mapCarrierToGeneric(shipment.carrier);
  const trackingNumber = shipment.trackingNumber || "";

  if (platform === "rakuten") {
    const client = createRakutenClient({ serviceSecret: credentials.serviceSecret, licenseKey: credentials.licenseKey });
    await client.createShipment({ orderNumber: order.externalOrderId, basketId: 1, shippingCompany: carrier, shippingNumber: trackingNumber });
  } else if (platform === "yahoo_shopping") {
    const client = createYahooShoppingClient({ accessToken: credentials.accessToken, sellerId: credentials.sellerId });
    await client.createShipment({ orderId: order.externalOrderId, carrier, trackingNumber });
  } else if (platform === "base") {
    const client = createBaseClient({ clientId: credentials.clientId, clientSecret: credentials.clientSecret, accessToken: credentials.accessToken, refreshToken: credentials.refreshToken || "" });
    const orderItems = await storage.getOrderItems(order.id);
    for (const item of orderItems) {
      await client.createShipment({ orderItemId: String(item.id) });
    }
  } else if (platform === "color_me") {
    const client = createColorMeClient({ accessToken: credentials.accessToken, clientId: credentials.clientId || "", clientSecret: credentials.clientSecret || "" });
    await client.createShipment({ saleId: parseInt(order.externalOrderId, 10), trackingNumber });
  } else if (platform === "qoo10") {
    const client = createQoo10Client({ apiKey: credentials.apiKey, userInfo: credentials.userInfo || "" });
    await client.createShipment({ orderNo: order.externalOrderId, shippingComp: carrier, trackingNumber });
  } else if (platform === "ebay") {
    const client = createEbayClient({ clientId: credentials.clientId, clientSecret: credentials.clientSecret, refreshToken: credentials.refreshToken });
    const orderItems = await storage.getOrderItems(order.id);
    await client.createShipment({ orderId: order.externalOrderId, trackingNumber, carrier, lineItems: orderItems.map(i => ({ lineItemId: String(i.id), quantity: i.quantity })) });
  } else if (platform === "etsy") {
    const client = createEtsyClient({ apiKey: credentials.apiKey, accessToken: credentials.accessToken, shopId: credentials.shopId });
    await client.createShipment({ receiptId: parseInt(order.externalOrderId, 10), trackingCode: trackingNumber, carrierName: carrier });
  } else if (platform === "makeshop") {
    const client = createMakeShopClient({ shopId: credentials.shopId, authToken: credentials.authToken });
    await client.createShipment({ orderId: order.externalOrderId, trackingNumber, shippingCompany: carrier });
  } else if (platform === "au_pay") {
    const client = createAuPayClient({ shopId: credentials.shopId, accessToken: credentials.accessToken, apiKey: credentials.apiKey || "" });
    await client.createShipment({ orderId: order.externalOrderId, shippingCompany: carrier, trackingNumber });
  } else if (platform === "mercari_shops") {
    const client = createMercariClient({ shopId: credentials.shopId, accessToken: credentials.accessToken });
    await client.createShipment({ orderId: order.externalOrderId, trackingNumber, shippingCompany: carrier });
  } else if (platform === "stores_jp") {
    const client = createStoresClient({ accessToken: credentials.accessToken, storeId: credentials.storeId });
    await client.createShipment({ orderId: order.externalOrderId, trackingNumber, shippingCompany: carrier });
  } else if (platform === "futureshop") {
    const client = createFutureshopClient({ shopId: credentials.shopId, apiKey: credentials.apiKey });
    await client.createShipment({ orderId: order.externalOrderId, trackingNumber, shippingCompany: carrier });
  }

  return {
    success: true,
    externalFulfillmentId: order.externalOrderId,
  };
}
