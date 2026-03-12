import { storage } from "../storage";
import { decryptToken } from "../encryption";
import type { Warehouse, WarehouseShipment, Order, WarehouseShipmentStatus } from "@shared/schema";
import { onWarehouseShipmentCompleted } from "./automation-engine";

export interface WarehouseProvider {
  submitShipment(warehouse: Warehouse, order: Order, items: { sku: string; quantity: number }[]): Promise<{ externalShipmentId: string }>;
  getShipmentStatus(warehouse: Warehouse, externalShipmentId: string): Promise<{ status: WarehouseShipmentStatus; trackingNumber?: string; carrier?: string }>;
  cancelShipment(warehouse: Warehouse, externalShipmentId: string): Promise<boolean>;
}

async function getSystemSetting(key: string): Promise<string | null> {
  const setting = await storage.getSystemSetting(key);
  if (!setting?.value) return null;
  return setting.isEncrypted ? (decryptToken(setting.value) || setting.value) : setting.value;
}

class FbaMultiChannelProvider implements WarehouseProvider {
  private async getCredentials(): Promise<{ accessKeyId: string; secretAccessKey: string; region: string } | null> {
    const [accessKeyId, secretAccessKey, region] = await Promise.all([
      getSystemSetting("warehouse_fba_access_key_id"),
      getSystemSetting("warehouse_fba_secret_access_key"),
      getSystemSetting("warehouse_fba_region"),
    ]);
    if (!accessKeyId || !secretAccessKey) return null;
    return { accessKeyId, secretAccessKey, region: region || "us-east-1" };
  }

  private async signedRequest(
    method: string,
    url: string,
    creds: { accessKeyId: string; secretAccessKey: string; region: string },
    body?: object,
  ): Promise<Response> {
    const { createHmac, createHash } = await import("crypto");
    const now = new Date();
    const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, "").slice(0, 15) + "Z";
    const dateStamp = amzDate.slice(0, 8);

    const parsedUrl = new URL(url);
    const host = parsedUrl.host;
    const canonicalUri = parsedUrl.pathname;
    const canonicalQuerystring = parsedUrl.search.slice(1);
    const bodyString = body ? JSON.stringify(body) : "";
    const contentType = "application/json";

    const payloadHash = createHash("sha256").update(bodyString).digest("hex");
    const canonicalHeaders = `content-type:${contentType}\nhost:${host}\nx-amz-date:${amzDate}\n`;
    const signedHeaders = "content-type;host;x-amz-date";
    const canonicalRequest = [method, canonicalUri, canonicalQuerystring, canonicalHeaders, signedHeaders, payloadHash].join("\n");

    const algorithm = "AWS4-HMAC-SHA256";
    const service = "execute-api";
    const credentialScope = `${dateStamp}/${creds.region}/${service}/aws4_request`;
    const stringToSign = [algorithm, amzDate, credentialScope, createHash("sha256").update(canonicalRequest).digest("hex")].join("\n");

    const signingKey = (() => {
      const kDate = createHmac("sha256", `AWS4${creds.secretAccessKey}`).update(dateStamp).digest();
      const kRegion = createHmac("sha256", kDate).update(creds.region).digest();
      const kService = createHmac("sha256", kRegion).update(service).digest();
      return createHmac("sha256", kService).update("aws4_request").digest();
    })();

    const signature = createHmac("sha256", signingKey).update(stringToSign).digest("hex");
    const authHeader = `${algorithm} Credential=${creds.accessKeyId}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;

    return fetch(url, {
      method,
      headers: {
        "Content-Type": contentType,
        "x-amz-date": amzDate,
        "Authorization": authHeader,
      },
      body: body ? bodyString : undefined,
    });
  }

  async submitShipment(warehouse: Warehouse, order: Order, items: { sku: string; quantity: number }[]): Promise<{ externalShipmentId: string }> {
    const creds = await this.getCredentials();
    if (!creds) {
      console.warn("[FBA] No credentials configured, using simulation mode");
      return { externalShipmentId: `FBA-SIM-${Date.now()}-${Math.random().toString(36).substring(2, 8)}` };
    }

    try {
      const endpoint = `https://sellingpartnerapi-${creds.region === "us-east-1" ? "na" : "fe"}.amazon.com`;
      const payload = {
        marketplaceId: "A1VC38T7YXB528",
        displayableOrderId: order.externalOrderId || order.id,
        displayableOrderDate: (order.orderDate || new Date()).toISOString(),
        displayableOrderComment: "FBA MCF出荷",
        shippingSpeedCategory: "Standard",
        destinationAddress: {
          name: order.shippingName || order.customerName || "",
          line1: order.shippingAddress1 || "",
          line2: order.shippingAddress2 || undefined,
          city: order.shippingCity || "",
          stateOrProvinceCode: order.shippingPrefecture || "",
          postalCode: order.shippingPostalCode || "",
          countryCode: "JP",
          phoneNumber: order.shippingPhone || "",
        },
        items: items.map(item => ({
          sellerSku: item.sku,
          sellerFulfillmentOrderItemId: `${order.id}-${item.sku}`.substring(0, 50),
          quantity: item.quantity,
          perUnitDeclaredValue: { currencyCode: "JPY", value: "0" },
        })),
        fulfillmentAction: "Ship",
        fulfillmentPolicy: "FillOrKill",
      };

      const res = await this.signedRequest("POST", `${endpoint}/fba/outbound/2020-07-01/fulfillmentOrders`, creds, payload);

      if (!res.ok) {
        const errText = await res.text();
        throw new Error(`FBA MCF出荷依頼エラー (${res.status}): ${errText}`);
      }

      const data = await res.json() as { fulfillmentOrderId?: string };
      const externalId = data.fulfillmentOrderId || `FBA-MCF-${Date.now()}`;
      console.log(`[FBA] Shipment submitted: ${externalId}`);
      return { externalShipmentId: externalId };
    } catch (error: any) {
      console.error("[FBA] submitShipment error:", error.message);
      throw error;
    }
  }

  async getShipmentStatus(warehouse: Warehouse, externalShipmentId: string): Promise<{ status: WarehouseShipmentStatus; trackingNumber?: string; carrier?: string }> {
    const creds = await this.getCredentials();
    if (!creds) return { status: "processing" };

    try {
      const endpoint = `https://sellingpartnerapi-${creds.region === "us-east-1" ? "na" : "fe"}.amazon.com`;
      const res = await this.signedRequest("GET", `${endpoint}/fba/outbound/2020-07-01/fulfillmentOrders/${encodeURIComponent(externalShipmentId)}`, creds);
      if (!res.ok) return { status: "processing" };

      const data = await res.json() as {
        payload?: {
          fulfillmentOrder?: { fulfillmentOrderStatus?: string };
          fulfillmentShipments?: Array<{
            fulfillmentShipmentPackages?: Array<{ trackingNumber?: string; carrierCode?: string }>;
          }>;
        };
      };

      const orderStatus = data.payload?.fulfillmentOrder?.fulfillmentOrderStatus || "";
      const firstPackage = data.payload?.fulfillmentShipments?.[0]?.fulfillmentShipmentPackages?.[0];

      const statusMap: Record<string, WarehouseShipmentStatus> = {
        "RECEIVED": "submitted", "INVALID": "failed", "PLANNING": "processing",
        "PROCESSING": "processing", "CANCELLED": "cancelled",
        "COMPLETE": "shipped", "COMPLETE_PARTIALLED": "shipped", "UNFULFILLABLE": "failed",
      };

      return {
        status: statusMap[orderStatus] || "processing",
        trackingNumber: firstPackage?.trackingNumber,
        carrier: firstPackage?.carrierCode,
      };
    } catch (error: any) {
      console.error("[FBA] getShipmentStatus error:", error.message);
      return { status: "processing" };
    }
  }

  async cancelShipment(warehouse: Warehouse, externalShipmentId: string): Promise<boolean> {
    const creds = await this.getCredentials();
    if (!creds) return false;

    try {
      const endpoint = `https://sellingpartnerapi-${creds.region === "us-east-1" ? "na" : "fe"}.amazon.com`;
      const res = await this.signedRequest("PUT", `${endpoint}/fba/outbound/2020-07-01/fulfillmentOrders/${encodeURIComponent(externalShipmentId)}/cancel`, creds);
      return res.ok;
    } catch (error: any) {
      console.error("[FBA] cancelShipment error:", error.message);
      return false;
    }
  }
}

class OpenlogiProvider implements WarehouseProvider {
  private async getCredentials(): Promise<{ apiKey: string; apiSecret: string; endpoint: string } | null> {
    const [apiKey, apiSecret, endpoint] = await Promise.all([
      getSystemSetting("warehouse_openlogi_api_key"),
      getSystemSetting("warehouse_openlogi_api_secret"),
      getSystemSetting("warehouse_openlogi_endpoint"),
    ]);
    if (!apiKey) return null;
    return { apiKey, apiSecret: apiSecret || "", endpoint: endpoint || "https://api.openlogi.com" };
  }

  private async request(creds: { apiKey: string; apiSecret: string; endpoint: string }, method: string, path: string, body?: object): Promise<Response> {
    return fetch(`${creds.endpoint}${path}`, {
      method,
      headers: {
        "Content-Type": "application/json",
        "X-API-KEY": creds.apiKey,
        ...(creds.apiSecret ? { "X-API-SECRET": creds.apiSecret } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
  }

  async submitShipment(warehouse: Warehouse, order: Order, items: { sku: string; quantity: number }[]): Promise<{ externalShipmentId: string }> {
    const creds = await this.getCredentials();
    if (!creds) {
      console.warn("[OpenLogi] No credentials configured, using simulation mode");
      return { externalShipmentId: `OL-SIM-${Date.now()}-${Math.random().toString(36).substring(2, 8)}` };
    }

    try {
      const payload = {
        identifier: order.externalOrderId || order.id,
        delivery_name: order.shippingName || order.customerName || "",
        delivery_postal: (order.shippingPostalCode || "").replace("-", ""),
        delivery_prefecture: order.shippingPrefecture || "",
        delivery_address: [order.shippingAddress1, order.shippingAddress2].filter(Boolean).join(" "),
        delivery_phone: order.shippingPhone || "",
        delivery_company: "",
        items: items.map(item => ({ code: item.sku, quantity: item.quantity })),
        delivery_service: "yamato_cool_normal",
        cash_on_delivery: false,
      };

      const res = await this.request(creds, "POST", "/api/v2/shipments", payload);
      if (!res.ok) {
        const errText = await res.text();
        throw new Error(`OpenLogi出荷依頼エラー (${res.status}): ${errText}`);
      }

      const data = await res.json() as { id?: string | number };
      const externalId = String(data.id || `OL-${Date.now()}`);
      console.log(`[OpenLogi] Shipment submitted: ${externalId}`);
      return { externalShipmentId: externalId };
    } catch (error: any) {
      console.error("[OpenLogi] submitShipment error:", error.message);
      throw error;
    }
  }

  async getShipmentStatus(warehouse: Warehouse, externalShipmentId: string): Promise<{ status: WarehouseShipmentStatus; trackingNumber?: string; carrier?: string }> {
    const creds = await this.getCredentials();
    if (!creds) return { status: "processing" };

    try {
      const res = await this.request(creds, "GET", `/api/v2/shipments/${encodeURIComponent(externalShipmentId)}`);
      if (!res.ok) return { status: "processing" };

      const data = await res.json() as { status?: string; tracking_number?: string; carrier?: string };
      const statusMap: Record<string, WarehouseShipmentStatus> = {
        "waiting": "submitted", "preparing": "processing", "prepared": "processing",
        "shipping": "processing", "shipped": "shipped", "delivered": "shipped",
        "cancelled": "cancelled", "error": "failed",
      };

      return { status: statusMap[data.status || ""] || "processing", trackingNumber: data.tracking_number, carrier: data.carrier };
    } catch (error: any) {
      console.error("[OpenLogi] getShipmentStatus error:", error.message);
      return { status: "processing" };
    }
  }

  async cancelShipment(warehouse: Warehouse, externalShipmentId: string): Promise<boolean> {
    const creds = await this.getCredentials();
    if (!creds) return false;

    try {
      const res = await this.request(creds, "DELETE", `/api/v2/shipments/${encodeURIComponent(externalShipmentId)}`);
      return res.ok;
    } catch (error: any) {
      console.error("[OpenLogi] cancelShipment error:", error.message);
      return false;
    }
  }
}

class StockcrewProvider implements WarehouseProvider {
  private async getCredentials(): Promise<{ apiKey: string; apiSecret: string; endpoint: string } | null> {
    const [apiKey, apiSecret, endpoint] = await Promise.all([
      getSystemSetting("warehouse_stockcrew_api_key"),
      getSystemSetting("warehouse_stockcrew_api_secret"),
      getSystemSetting("warehouse_stockcrew_endpoint"),
    ]);
    if (!apiKey) return null;
    return { apiKey, apiSecret: apiSecret || "", endpoint: endpoint || "https://api.stockcrew.jp" };
  }

  private async request(creds: { apiKey: string; apiSecret: string; endpoint: string }, method: string, path: string, body?: object): Promise<Response> {
    const { createHmac } = await import("crypto");
    const timestamp = String(Date.now());
    const bodyString = body ? JSON.stringify(body) : "";
    const signature = creds.apiSecret
      ? createHmac("sha256", creds.apiSecret).update(`${timestamp}${bodyString}`).digest("hex")
      : "";

    return fetch(`${creds.endpoint}${path}`, {
      method,
      headers: {
        "Content-Type": "application/json",
        "X-API-KEY": creds.apiKey,
        "X-TIMESTAMP": timestamp,
        ...(signature ? { "X-SIGNATURE": signature } : {}),
      },
      body: body ? bodyString : undefined,
    });
  }

  async submitShipment(warehouse: Warehouse, order: Order, items: { sku: string; quantity: number }[]): Promise<{ externalShipmentId: string }> {
    const creds = await this.getCredentials();
    if (!creds) {
      console.warn("[StockCrew] No credentials configured, using simulation mode");
      return { externalShipmentId: `SC-SIM-${Date.now()}-${Math.random().toString(36).substring(2, 8)}` };
    }

    try {
      const payload = {
        order_id: order.externalOrderId || order.id,
        shipping: {
          name: order.shippingName || order.customerName || "",
          postal_code: order.shippingPostalCode || "",
          prefecture: order.shippingPrefecture || "",
          address1: order.shippingAddress1 || "",
          address2: order.shippingAddress2 || "",
          phone: order.shippingPhone || "",
        },
        items: items.map(item => ({ sku: item.sku, quantity: item.quantity })),
      };

      const res = await this.request(creds, "POST", "/v1/shipments", payload);
      if (!res.ok) {
        const errText = await res.text();
        throw new Error(`StockCrew出荷依頼エラー (${res.status}): ${errText}`);
      }

      const data = await res.json() as { shipment_id?: string | number };
      const externalId = String(data.shipment_id || `SC-${Date.now()}`);
      console.log(`[StockCrew] Shipment submitted: ${externalId}`);
      return { externalShipmentId: externalId };
    } catch (error: any) {
      console.error("[StockCrew] submitShipment error:", error.message);
      throw error;
    }
  }

  async getShipmentStatus(warehouse: Warehouse, externalShipmentId: string): Promise<{ status: WarehouseShipmentStatus; trackingNumber?: string; carrier?: string }> {
    const creds = await this.getCredentials();
    if (!creds) return { status: "processing" };

    try {
      const res = await this.request(creds, "GET", `/v1/shipments/${encodeURIComponent(externalShipmentId)}`);
      if (!res.ok) return { status: "processing" };

      const data = await res.json() as { status?: string; tracking_number?: string; carrier?: string };
      const statusMap: Record<string, WarehouseShipmentStatus> = {
        "pending": "submitted", "processing": "processing", "picked": "processing",
        "packed": "processing", "shipped": "shipped", "delivered": "shipped",
        "cancelled": "cancelled", "failed": "failed",
      };

      return { status: statusMap[data.status || ""] || "processing", trackingNumber: data.tracking_number, carrier: data.carrier };
    } catch (error: any) {
      console.error("[StockCrew] getShipmentStatus error:", error.message);
      return { status: "processing" };
    }
  }

  async cancelShipment(warehouse: Warehouse, externalShipmentId: string): Promise<boolean> {
    const creds = await this.getCredentials();
    if (!creds) return false;

    try {
      const res = await this.request(creds, "DELETE", `/v1/shipments/${encodeURIComponent(externalShipmentId)}`);
      return res.ok;
    } catch (error: any) {
      console.error("[StockCrew] cancelShipment error:", error.message);
      return false;
    }
  }
}

function getProvider(warehouseType: string): WarehouseProvider {
  switch (warehouseType) {
    case "fba": return new FbaMultiChannelProvider();
    case "openlogi": return new OpenlogiProvider();
    case "stockcrew": return new StockcrewProvider();
    default: throw new Error(`Unsupported warehouse type: ${warehouseType}`);
  }
}

export async function submitWarehouseShipment(warehouseId: string, orderId: string): Promise<WarehouseShipment> {
  const warehouse = await storage.getWarehouse(warehouseId);
  if (!warehouse) throw new Error("倉庫が見つかりません");
  if (!warehouse.isActive) throw new Error("この倉庫は無効です");

  const order = await storage.getOrder(orderId);
  if (!order) throw new Error("注文が見つかりません");

  const orderItems = await storage.getOrderItems(orderId);
  const items = orderItems.map(item => ({ sku: item.sku || "", quantity: item.quantity }));

  const provider = getProvider(warehouse.type);
  const result = await provider.submitShipment(warehouse, order, items);

  return await storage.createWarehouseShipment({
    orderId,
    warehouseId,
    externalShipmentId: result.externalShipmentId,
    status: "submitted",
    submittedAt: new Date(),
  });
}

export async function pollWarehouseShipmentStatus(shipmentId: string): Promise<WarehouseShipment> {
  const shipment = await storage.getWarehouseShipment(shipmentId);
  if (!shipment) throw new Error("出荷指示が見つかりません");

  if (shipment.status === "shipped" || shipment.status === "cancelled" || shipment.status === "failed") {
    return shipment;
  }

  const warehouse = await storage.getWarehouse(shipment.warehouseId);
  if (!warehouse) throw new Error("倉庫が見つかりません");

  if (!shipment.externalShipmentId) return shipment;

  const provider = getProvider(warehouse.type);
  const status = await provider.getShipmentStatus(warehouse, shipment.externalShipmentId);

  const updateData: Record<string, any> = { status: status.status };
  if (status.trackingNumber) updateData.trackingNumber = status.trackingNumber;
  if (status.carrier) updateData.carrier = status.carrier;
  if (status.status === "shipped") updateData.shippedAt = new Date();

  const updated = await storage.updateWarehouseShipment(shipmentId, updateData);

  if (status.status === "shipped") {
    const order = await storage.getOrder(shipment.orderId);
    if (order) {
      if (status.trackingNumber && status.carrier) {
        await storage.createShipment({ orderId: shipment.orderId, carrier: status.carrier, trackingNumber: status.trackingNumber });
        await storage.updateOrderStatus(shipment.orderId, "shipped");
      }
      try { await onWarehouseShipmentCompleted(order); } catch (e) {
        console.error("[warehouse] Failed to trigger shipment_completed automation:", e);
      }
    }
  }

  return updated || shipment;
}

export async function retryWarehouseShipment(shipmentId: string): Promise<WarehouseShipment> {
  const shipment = await storage.getWarehouseShipment(shipmentId);
  if (!shipment) throw new Error("出荷指示が見つかりません");
  if (shipment.status !== "failed") throw new Error("リトライできるのは失敗した出荷指示のみです");

  const warehouse = await storage.getWarehouse(shipment.warehouseId);
  if (!warehouse) throw new Error("倉庫が見つかりません");

  const order = await storage.getOrder(shipment.orderId);
  if (!order) throw new Error("注文が見つかりません");

  const orderItems = await storage.getOrderItems(shipment.orderId);
  const items = orderItems.map(item => ({ sku: item.sku || "", quantity: item.quantity }));
  const provider = getProvider(warehouse.type);

  try {
    const result = await provider.submitShipment(warehouse, order, items);
    const updated = await storage.updateWarehouseShipment(shipmentId, {
      status: "submitted",
      externalShipmentId: result.externalShipmentId,
      submittedAt: new Date(),
      errorMessage: null,
    });
    return updated || shipment;
  } catch (err: any) {
    await storage.updateWarehouseShipment(shipmentId, { status: "failed", errorMessage: err.message });
    throw err;
  }
}
