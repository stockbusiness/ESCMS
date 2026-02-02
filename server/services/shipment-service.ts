import { storage } from "../storage";
import { decryptToken } from "../encryption";
import { createAmazonClient } from "./amazon-sp-api";
import { createShopifyClient } from "./shopify-api";
import { createWixClient } from "./wix-api";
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
  
  // If no real credentials, return error - credentials are required for production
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

// Map our carrier codes to Amazon carrier codes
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

// Map our carrier codes to Shopify carrier names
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

// Map our carrier codes to WIX carrier names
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

  // Get order items to include in shipment confirmation
  const orderItems = await storage.getOrderItems(order.id);

  // For Amazon, we use the Orders API to confirm shipment
  // Note: This is a simplified version - real implementation would use the Feeds API
  // for bulk shipment confirmations or the Shipping API for single orders
  
  const result = await client.confirmShipment(order.externalOrderId, {
    carrierCode: mapCarrierToAmazon(shipment.carrier),
    trackingNumber: shipment.trackingNumber || undefined,
    items: orderItems.map(item => ({
      orderItemId: item.sku, // In real implementation, this would be the Amazon OrderItemId
      quantity: item.quantity,
    })),
  });

  return {
    success: true,
    externalFulfillmentId: result.shipmentId,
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
    accessToken: credentials.accessToken,
  });

  // Get order items to include in fulfillment
  const orderItems = await storage.getOrderItems(order.id);

  // Extract the Shopify order ID from the external order ID
  // Shopify order names are like "#1001", but we need the numeric ID for the API
  // For this MVP, we'll store and use the order name, but in production,
  // we'd store the numeric ID in a separate field
  
  const result = await client.createFulfillment(order.externalOrderId, {
    tracking_number: shipment.trackingNumber || undefined,
    tracking_company: mapCarrierToShopify(shipment.carrier),
    notify_customer: true,
    line_items: orderItems.map(item => ({
      id: 0, // In real implementation, this would be the Shopify line item ID
      quantity: item.quantity,
    })),
  });

  return {
    success: true,
    externalFulfillmentId: result.id,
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

  // Get order items to include in fulfillment
  const orderItems = await storage.getOrderItems(order.id);

  // Create fulfillment for WIX order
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
