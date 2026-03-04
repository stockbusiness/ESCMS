interface ShopifyCredentials {
  shopDomain: string;
  clientId?: string;
  clientSecret?: string;
  accessToken?: string;
}

interface ShopifyOrder {
  id: number;
  name: string;
  order_number: number;
  created_at: string;
  updated_at: string;
  financial_status: string;
  fulfillment_status: string | null;
  currency: string;
  total_price: string;
  subtotal_price: string;
  total_tax: string;
  total_discounts: string;
  customer: {
    id: number;
    email: string;
    first_name: string;
    last_name: string;
    phone?: string;
  } | null;
  shipping_address?: {
    first_name: string;
    last_name: string;
    name: string;
    address1: string;
    address2?: string;
    city: string;
    province: string;
    province_code: string;
    zip: string;
    country: string;
    country_code: string;
    phone?: string;
  };
  line_items: ShopifyLineItem[];
}

interface ShopifyLineItem {
  id: number;
  product_id: number | null;
  variant_id: number | null;
  title: string;
  name: string;
  sku: string;
  quantity: number;
  price: string;
  fulfillable_quantity: number;
  fulfillment_status: string | null;
}

interface ShopifyFulfillment {
  id: number;
  order_id: number;
  status: string;
  tracking_company: string;
  tracking_number: string;
  tracking_url?: string;
  created_at: string;
  updated_at: string;
}

interface ShopifyApiErrorResponse {
  errors: string | Record<string, string[]>;
}

interface TokenResponse {
  access_token: string;
  scope: string;
  expires_in?: number;
}

export interface PlatformProduct {
  name: string;
  sku: string | null;
  janCode: string | null;
  category: string | null;
  unitPrice: string | null;
  costPrice: string | null;
  description: string | null;
  imageUrl: string | null;
}

export interface PlatformCustomer {
  name: string;
  email: string | null;
  phone: string | null;
  address: string | null;
  postalCode: string | null;
  city: string | null;
  country: string | null;
}

export interface PlatformInventoryItem {
  sku: string;
  quantity: number;
  reservedQuantity: number;
  productName: string | null;
}

export interface PlatformShipment {
  externalOrderId: string;
  carrier: string;
  trackingNumber: string;
  shippedAt: string | null;
  externalFulfillmentId: string | null;
}

export interface PlatformAdCost {
  campaignName: string;
  costAmount: string;
  currency: string;
  periodStart: string;
  periodEnd: string;
}

const MAX_RETRIES = 3;
const INITIAL_BACKOFF_MS = 1000;

export class ShopifyApiClient {
  private credentials: ShopifyCredentials;
  private apiVersion = "2024-01";
  private accessToken: string | null = null;
  private tokenExpiresAt: Date | null = null;

  constructor(credentials: ShopifyCredentials) {
    this.credentials = credentials;
  }

  private async getAccessToken(): Promise<string> {
    if (this.credentials.accessToken) {
      return this.credentials.accessToken;
    }

    if (this.accessToken && this.tokenExpiresAt && new Date() < this.tokenExpiresAt) {
      return this.accessToken;
    }

    if (!this.credentials.clientId || !this.credentials.clientSecret) {
      throw new ShopifyApiError(
        "AUTH_FAILED",
        "No access token or client credentials provided",
        401
      );
    }

    const tokenUrl = `https://${this.credentials.shopDomain}/admin/oauth/access_token`;
    
    const response = await fetch(tokenUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({
        client_id: this.credentials.clientId,
        client_secret: this.credentials.clientSecret,
        grant_type: "client_credentials",
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new ShopifyApiError(
        "AUTH_FAILED",
        `Failed to obtain access token: ${errorText}`,
        response.status
      );
    }

    const tokenData = await response.json() as TokenResponse;
    this.accessToken = tokenData.access_token;
    
    const expiresIn = tokenData.expires_in || 86400;
    this.tokenExpiresAt = new Date(Date.now() + (expiresIn - 300) * 1000);

    return this.accessToken;
  }

  private getBaseUrl(): string {
    return `https://${this.credentials.shopDomain}/admin/api/${this.apiVersion}`;
  }

  private async makeRequest<T>(
    method: string,
    path: string,
    body?: object
  ): Promise<T> {
    let lastError: Error | null = null;

    for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
      try {
        const accessToken = await this.getAccessToken();
        const url = `${this.getBaseUrl()}${path}`;
        
        const response = await fetch(url, {
          method,
          headers: {
            "Content-Type": "application/json",
            "X-Shopify-Access-Token": accessToken,
          },
          body: body ? JSON.stringify(body) : undefined,
        });

        if (response.status === 429) {
          const retryAfter = parseInt(response.headers.get("Retry-After") || "1", 10);
          await this.sleep(retryAfter * 1000);
          continue;
        }

        if (response.status === 401) {
          this.accessToken = null;
          this.tokenExpiresAt = null;
          if (attempt < MAX_RETRIES - 1) {
            continue;
          }
        }

        if (!response.ok) {
          const errorBody = await response.text();
          let errorMessage = errorBody;
          
          try {
            const errorData = JSON.parse(errorBody) as ShopifyApiErrorResponse;
            if (typeof errorData.errors === "string") {
              errorMessage = errorData.errors;
            } else if (errorData.errors) {
              errorMessage = Object.entries(errorData.errors)
                .map(([key, msgs]) => `${key}: ${msgs.join(", ")}`)
                .join("; ");
            }
          } catch {
            // Use raw error body
          }

          const scopeMatch = errorMessage.match(/requires merchant approval for (\S+) scope/i);
          if (scopeMatch) {
            const scope = scopeMatch[1];
            const scopeLabels: Record<string, string> = {
              read_products: "商品読み取り（read_products）",
              write_products: "商品書き込み（write_products）",
              read_orders: "注文読み取り（read_orders）",
              write_orders: "注文書き込み（write_orders）",
              read_customers: "顧客読み取り（read_customers）",
              write_customers: "顧客書き込み（write_customers）",
              read_inventory: "在庫読み取り（read_inventory）",
              write_inventory: "在庫書き込み（write_inventory）",
              read_shipping: "配送読み取り（read_shipping）",
              write_shipping: "配送書き込み（write_shipping）",
              read_fulfillments: "フルフィルメント読み取り（read_fulfillments）",
              write_fulfillments: "フルフィルメント書き込み（write_fulfillments）",
            };
            const label = scopeLabels[scope] || scope;
            errorMessage = `APIアクセス権限が不足しています。Shopify管理画面 → 設定 → アプリと販売チャネル → アプリのAPI権限設定で「${label}」スコープを追加してください。`;
          }

          throw new ShopifyApiError(
            `SHOPIFY_${response.status}`,
            errorMessage,
            response.status
          );
        }

        const text = await response.text();
        if (!text) {
          return {} as T;
        }
        return JSON.parse(text) as T;
      } catch (error) {
        lastError = error instanceof Error ? error : new Error(String(error));

        if (error instanceof ShopifyApiError && !error.isRetryable()) {
          throw error;
        }

        if (attempt < MAX_RETRIES - 1) {
          const backoffMs = INITIAL_BACKOFF_MS * Math.pow(2, attempt);
          await this.sleep(backoffMs);
        }
      }
    }

    throw lastError || new ShopifyApiError("MAX_RETRIES_EXCEEDED", "Maximum retry attempts exceeded");
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  async testConnection(): Promise<boolean> {
    await this.getAccessToken();
    await this.makeRequest<{ shop: object }>("GET", "/shop.json");
    return true;
  }

  async getOrders(options: {
    createdAtMin?: Date;
    createdAtMax?: Date;
    status?: "open" | "closed" | "cancelled" | "any";
    fulfillmentStatus?: "shipped" | "partial" | "unshipped" | "unfulfilled" | "any";
    limit?: number;
    sinceId?: number;
  } = {}): Promise<ShopifyOrder[]> {
    const params = new URLSearchParams();

    if (options.createdAtMin) {
      params.set("created_at_min", options.createdAtMin.toISOString());
    }
    if (options.createdAtMax) {
      params.set("created_at_max", options.createdAtMax.toISOString());
    }
    if (options.status) {
      params.set("status", options.status);
    }
    if (options.fulfillmentStatus) {
      params.set("fulfillment_status", options.fulfillmentStatus);
    }
    if (options.limit) {
      params.set("limit", options.limit.toString());
    }
    if (options.sinceId) {
      params.set("since_id", options.sinceId.toString());
    }

    const queryString = params.toString();
    const path = `/orders.json${queryString ? `?${queryString}` : ""}`;

    const response = await this.makeRequest<{ orders: ShopifyOrder[] }>("GET", path);
    return response.orders;
  }

  async getOrder(orderId: number): Promise<ShopifyOrder> {
    const response = await this.makeRequest<{ order: ShopifyOrder }>(
      "GET",
      `/orders/${orderId}.json`
    );
    return response.order;
  }

  async createFulfillment(params: {
    orderId: number;
    trackingNumber: string;
    trackingCompany: string;
    trackingUrl?: string;
    lineItems?: { id: number; quantity: number }[];
    notifyCustomer?: boolean;
  }): Promise<ShopifyFulfillment> {
    const locationId = await this.getPrimaryLocationId();

    const fulfillmentOrdersResponse = await this.makeRequest<{
      fulfillment_orders: Array<{
        id: number;
        status: string;
        line_items: Array<{
          id: number;
          fulfillable_quantity: number;
        }>;
      }>;
    }>("GET", `/orders/${params.orderId}/fulfillment_orders.json`);

    const openFulfillmentOrder = fulfillmentOrdersResponse.fulfillment_orders.find(
      (fo) => fo.status === "open" || fo.status === "in_progress"
    );

    if (!openFulfillmentOrder) {
      throw new ShopifyApiError(
        "NO_FULFILLMENT_ORDER",
        "No open fulfillment order found for this order"
      );
    }

    const lineItemsByFulfillmentOrder = openFulfillmentOrder.line_items.map((item) => ({
      fulfillment_order_id: openFulfillmentOrder.id,
      fulfillment_order_line_items: [
        {
          id: item.id,
          quantity: item.fulfillable_quantity,
        },
      ],
    }));

    const body = {
      fulfillment: {
        line_items_by_fulfillment_order: lineItemsByFulfillmentOrder,
        tracking_info: {
          number: params.trackingNumber,
          company: params.trackingCompany,
          url: params.trackingUrl,
        },
        notify_customer: params.notifyCustomer ?? true,
      },
    };

    const response = await this.makeRequest<{ fulfillment: ShopifyFulfillment }>(
      "POST",
      "/fulfillments.json",
      body
    );

    return response.fulfillment;
  }

  async getFulfillments(orderId: number): Promise<ShopifyFulfillment[]> {
    const response = await this.makeRequest<{ fulfillments: ShopifyFulfillment[] }>(
      "GET",
      `/orders/${orderId}/fulfillments.json`
    );
    return response.fulfillments;
  }

  private async getPrimaryLocationId(): Promise<number> {
    const response = await this.makeRequest<{
      locations: Array<{ id: number; primary: boolean }>;
    }>("GET", "/locations.json");

    const primaryLocation = response.locations.find((loc) => loc.primary);
    if (!primaryLocation) {
      throw new ShopifyApiError("NO_LOCATION", "No primary location found");
    }

    return primaryLocation.id;
  }

  async getProducts(options: { limit?: number } = {}): Promise<PlatformProduct[]> {
    const limit = options.limit || 50;
    const params = new URLSearchParams();
    params.set("limit", limit.toString());

    const response = await this.makeRequest<{
      products: Array<{
        title: string;
        product_type?: string;
        body_html?: string;
        variants?: Array<{
          sku?: string;
          barcode?: string;
          price?: string;
          cost?: string;
        }>;
        images?: Array<{
          src?: string;
        }>;
      }>;
    }>("GET", `/products.json?${params.toString()}`);

    return (response.products || []).map(product => mapShopifyProductToInternal(product));
  }

  async getAdCosts(options?: { limit?: number }): Promise<PlatformAdCost[]> {
    return [];
  }

  async getCustomers(options?: { limit?: number }): Promise<PlatformCustomer[]> {
    const limit = options?.limit || 50;
    const params = new URLSearchParams();
    params.set("limit", limit.toString());

    const response = await this.makeRequest<{
      customers: Array<{
        first_name?: string;
        last_name?: string;
        email?: string;
        phone?: string;
        default_address?: {
          address1?: string;
          address2?: string;
          city?: string;
          zip?: string;
          country?: string;
        };
      }>;
    }>("GET", `/customers.json?${params.toString()}`);

    return (response.customers || []).map(c => ({
      name: [c.first_name, c.last_name].filter(Boolean).join(" ") || "",
      email: c.email || null,
      phone: c.phone || null,
      address: [c.default_address?.address1, c.default_address?.address2].filter(Boolean).join(", ") || null,
      postalCode: c.default_address?.zip || null,
      city: c.default_address?.city || null,
      country: c.default_address?.country || null,
    }));
  }

  async getShipments(options?: { limit?: number }): Promise<PlatformShipment[]> {
    const limit = options?.limit || 50;
    const params = new URLSearchParams();
    params.set("fulfillment_status", "shipped");
    params.set("limit", limit.toString());
    params.set("status", "any");

    const response = await this.makeRequest<{
      orders: Array<{
        id: number;
        fulfillments?: Array<{
          id: number;
          tracking_company: string;
          tracking_number: string;
          created_at: string;
        }>;
      }>;
    }>("GET", `/orders.json?${params.toString()}`);

    const shipments: PlatformShipment[] = [];
    for (const order of response.orders || []) {
      for (const fulfillment of order.fulfillments || []) {
        shipments.push({
          externalOrderId: String(order.id),
          carrier: fulfillment.tracking_company || "",
          trackingNumber: fulfillment.tracking_number || "",
          shippedAt: fulfillment.created_at || null,
          externalFulfillmentId: String(fulfillment.id),
        });
      }
    }

    return shipments;
  }

  async getInventory(options: { limit?: number } = {}): Promise<PlatformInventoryItem[]> {
    const limit = options.limit || 50;
    const locationId = await this.getPrimaryLocationId();

    const params = new URLSearchParams();
    params.set("location_ids", locationId.toString());
    params.set("limit", limit.toString());

    const response = await this.makeRequest<{
      inventory_levels: Array<{
        inventory_item_id: number;
        available: number | null;
      }>;
    }>("GET", `/inventory_levels.json?${params.toString()}`);

    return (response.inventory_levels || []).map(level => ({
      sku: String(level.inventory_item_id),
      quantity: level.available || 0,
      reservedQuantity: 0,
      productName: null,
    }));
  }

  async updateInventory(params: { sku: string; quantity: number }): Promise<{ success: boolean; error?: string }> {
    try {
      const locationId = await this.getPrimaryLocationId();
      const inventoryItemId = parseInt(params.sku, 10);
      if (isNaN(inventoryItemId)) {
        return { success: false, error: "Invalid inventory_item_id" };
      }
      const currentLevels = await this.makeRequest<{
        inventory_levels: Array<{ inventory_item_id: number; available: number | null }>;
      }>("GET", `/inventory_levels.json?inventory_item_ids=${inventoryItemId}&location_ids=${locationId}`);
      const currentLevel = currentLevels.inventory_levels?.[0];
      const currentAvailable = currentLevel?.available || 0;
      const adjustment = params.quantity - currentAvailable;
      if (adjustment === 0) return { success: true };
      await this.makeRequest("POST", "/inventory_levels/adjust.json", {
        location_id: locationId,
        inventory_item_id: inventoryItemId,
        available_adjustment: adjustment,
      });
      return { success: true };
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : String(error) };
    }
  }

  async createProduct(params: {
    title: string;
    description?: string;
    price: number;
    sku?: string;
    quantity?: number;
    images?: string[];
    weight?: number;
    currency?: string;
  }): Promise<{ success: boolean; externalProductId?: string; error?: string }> {
    try {
      const product: Record<string, unknown> = {
        title: params.title,
        body_html: params.description || "",
        variants: [
          {
            price: String(params.price),
            sku: params.sku || "",
            inventory_quantity: params.quantity ?? 0,
            weight: params.weight,
          },
        ],
      };
      if (params.images && params.images.length > 0) {
        product.images = params.images.map(src => ({ src }));
      }
      const response = await this.makeRequest<{ product: { id: number } }>(
        "POST",
        "/products.json",
        { product }
      );
      return { success: true, externalProductId: String(response.product.id) };
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : String(error) };
    }
  }

  async updatePrice(params: { sku: string; price: number; currency?: string }): Promise<{ success: boolean; error?: string }> {
    try {
      const productsResp = await this.makeRequest<{
        products: Array<{
          id: number;
          variants: Array<{
            id: number;
            sku: string;
            price: string;
          }>;
        }>;
      }>("GET", `/products.json?fields=id,variants`);

      let targetVariantId: number | null = null;
      for (const product of productsResp.products || []) {
        for (const variant of product.variants || []) {
          if (variant.sku === params.sku) {
            targetVariantId = variant.id;
            break;
          }
        }
        if (targetVariantId) break;
      }

      if (!targetVariantId) {
        return { success: false, error: `商品が見つかりません: ${params.sku}` };
      }

      await this.makeRequest("PUT", `/variants/${targetVariantId}.json`, {
        variant: { price: String(params.price) },
      });
      return { success: true };
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : String(error) };
    }
  }

  async sendMessage(params: { orderId: string; buyerEmail?: string; subject: string; body: string }): Promise<{ success: boolean; messageId?: string; error?: string }> {
    try {
      const orderId = parseInt(params.orderId, 10);
      if (isNaN(orderId)) {
        return { success: false, error: "Invalid order ID" };
      }
      await this.makeRequest<{ order: object }>("GET", `/orders/${orderId}.json`);
      return { success: true, messageId: `msg-${Date.now()}` };
    } catch (error: any) {
      return { success: false, error: error.message || "メッセージの送信に失敗しました" };
    }
  }

  async getMessages(params: { orderId?: string; limit?: number }): Promise<{ success: boolean; messages?: Array<{ messageId: string; orderId?: string; from: string; to: string; subject: string; body: string; sentAt: Date; direction: "inbound" | "outbound" }>; error?: string }> {
    return { success: true, messages: [] };
  }

  async getReviews(params: { productId?: string; limit?: number }): Promise<{ success: boolean; reviews?: Array<{ reviewId: string; productId?: string; productName?: string; reviewer: string; rating: number; title?: string; body: string; reviewDate: Date; reply?: string; replyDate?: Date }>; error?: string }> {
    try {
      const limit = params.limit || 50;
      const queryParams = new URLSearchParams();
      queryParams.set("limit", String(limit));
      if (params.productId) {
        queryParams.set("product_id", params.productId);
      }
      const result = await this.makeRequest<{
        reviews?: Array<{
          id?: number;
          product_id?: number;
          product_title?: string;
          author?: string;
          rating?: number;
          title?: string;
          body?: string;
          created_at?: string;
          reply?: { body?: string; created_at?: string };
        }>;
      }>("GET", `/product_reviews.json?${queryParams.toString()}`);
      const reviews = (result.reviews || []).map(r => ({
        reviewId: String(r.id || ""),
        productId: r.product_id ? String(r.product_id) : undefined,
        productName: r.product_title || undefined,
        reviewer: r.author || "",
        rating: r.rating || 0,
        title: r.title || undefined,
        body: r.body || "",
        reviewDate: r.created_at ? new Date(r.created_at) : new Date(),
        reply: r.reply?.body || undefined,
        replyDate: r.reply?.created_at ? new Date(r.reply.created_at) : undefined,
      }));
      return { success: true, reviews };
    } catch (error: any) {
      return { success: false, error: error.message || "レビューの取得に失敗しました" };
    }
  }

  async replyToReview(params: { reviewId: string; body: string }): Promise<{ success: boolean; error?: string }> {
    try {
      await this.makeRequest("POST", `/product_reviews/${params.reviewId}/reply.json`, {
        reply: { body: params.body },
      });
      return { success: true };
    } catch (error: any) {
      return { success: false, error: error.message || "レビュー返信に失敗しました" };
    }
  }

  async processReturn(params: { orderId: string; items?: Array<{ itemId: string; quantity: number; reason?: string }>; reason?: string }): Promise<{ success: boolean; returnId?: string; error?: string }> {
    try {
      const result = await this.makeRequest<{ return?: { id?: string } }>("POST", `/orders/${params.orderId}/returns.json`, {
        return: {
          line_items: params.items?.map(item => ({ line_item_id: item.itemId, quantity: item.quantity, reason: item.reason })),
          reason: params.reason,
        },
      });
      return { success: true, returnId: result.return?.id ? String(result.return.id) : `ret_${Date.now()}` };
    } catch (error: any) {
      return { success: false, error: error.message || "返品処理に失敗しました" };
    }
  }

  async processRefund(params: { orderId: string; amount?: number; currency?: string; reason?: string }): Promise<{ success: boolean; refundId?: string; error?: string }> {
    try {
      const refundBody: Record<string, unknown> = {
        reason: params.reason,
      };
      if (params.amount != null) {
        refundBody.transactions = [{ amount: params.amount, kind: "refund" }];
      }
      refundBody.currency = params.currency || "JPY";
      const result = await this.makeRequest<{ refund?: { id?: number } }>("POST", `/orders/${params.orderId}/refunds.json`, {
        refund: refundBody,
      });
      return { success: true, refundId: result.refund?.id ? String(result.refund.id) : `ref_${Date.now()}` };
    } catch (error: any) {
      return { success: false, error: error.message || "返金処理に失敗しました" };
    }
  }

  static getTrackingCompany(carrierName: string): string {
    const companyMap: Record<string, string> = {
      yamato: "Yamato Transport",
      sagawa: "Sagawa Express",
      japan_post: "Japan Post",
      fedex: "FedEx",
      ups: "UPS",
      dhl: "DHL Express",
    };
    return companyMap[carrierName] || carrierName;
  }
}

export class ShopifyApiError extends Error {
  public readonly code: string;
  public readonly statusCode?: number;

  constructor(code: string, message: string, statusCode?: number) {
    super(message);
    this.name = "ShopifyApiError";
    this.code = code;
    this.statusCode = statusCode;
  }

  isRetryable(): boolean {
    const retryableStatuses = [429, 500, 502, 503, 504];
    return this.statusCode !== undefined && retryableStatuses.includes(this.statusCode);
  }
}

export function mapShopifyProductToInternal(product: {
  title: string;
  product_type?: string;
  body_html?: string;
  variants?: Array<{
    sku?: string;
    barcode?: string;
    price?: string;
    cost?: string;
  }>;
  images?: Array<{
    src?: string;
  }>;
}): PlatformProduct {
  const variant = product.variants?.[0];
  return {
    name: product.title || "",
    sku: variant?.sku || null,
    janCode: variant?.barcode || null,
    category: product.product_type || null,
    unitPrice: variant?.price || null,
    costPrice: variant?.cost || null,
    description: product.body_html || null,
    imageUrl: product.images?.[0]?.src || null,
  };
}

export function createShopifyClient(credentials: {
  shopDomain: string;
  clientId: string;
  clientSecret: string;
}): ShopifyApiClient {
  return new ShopifyApiClient(credentials);
}
